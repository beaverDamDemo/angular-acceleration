import { Injectable } from '@angular/core';
import { AccelerationFunctionsService } from './acceleration-functions.service';

export type SimulationMode = 'singleRolling' | 'sixRolling' | 'sixStanding';

export interface SimulationEngine {
  label: string;
  maxRpm: number;
  shiftRpm: number;
  torqueData: number[];
  rpmDataWIP?: number[];
}

export interface SimulationPoint {
  time: number;
  speed: number;
  distance: number;
  rpm: number;
  gear: number;
}

export interface SimulationResult {
  engine: string;
  mode: SimulationMode;
  points: SimulationPoint[];
  completed: boolean;
  stopReason: 'distance' | 'timeLimit' | 'stopped';
}

export class SimulationError extends Error {}

@Injectable({ providedIn: 'root' })
export class SimulationService {
  readonly distanceMetres = 1609;
  private readonly timeStepMs = 50;
  private readonly timeLimitMs = 180000;
  private readonly transmissionConstant = 0.1258;

  constructor(private readonly acceleration: AccelerationFunctionsService) {}

  engineCurves(engine: SimulationEngine): { rpm: number; torque: number; power: number }[] {
    const sampleRpms = this.sampleRpms(engine);
    const rpms = new Set<number>([0, engine.maxRpm]);
    for (let rpm = 0; rpm < engine.maxRpm; rpm += 50) {
      rpms.add(rpm);
    }
    for (let i = 0; i < sampleRpms.length; i++) {
      if (sampleRpms[i] <= engine.maxRpm) {
        rpms.add(sampleRpms[i]);
      }
      if (i > 0) {
        const slope = (engine.torqueData[i] - engine.torqueData[i - 1]) / (sampleRpms[i] - sampleRpms[i - 1]);
        if (slope < 0) {
          const intercept = engine.torqueData[i - 1] - slope * sampleRpms[i - 1];
          const peakRpm = -intercept / (2 * slope);
          if (peakRpm > sampleRpms[i - 1] && peakRpm < sampleRpms[i] && peakRpm < engine.maxRpm) {
            rpms.add(peakRpm);
          }
        }
      }
    }
    return [...rpms].sort((a, b) => a - b).map(rpm => this.enginePoint(engine, rpm, sampleRpms));
  }

  private sampleRpms(engine: SimulationEngine): number[] {
    if (!Number.isFinite(engine.maxRpm) || engine.maxRpm <= 0 ||
        engine.torqueData.length < 2 || engine.torqueData.some(torque => !Number.isFinite(torque) || torque < 0)) {
      throw new SimulationError('The selected engine has invalid torque data.');
    }
    const measured = engine.rpmDataWIP;
    if (!measured?.length) {
      return engine.torqueData.map((_, index) => index * engine.maxRpm / (engine.torqueData.length - 1));
    }
    if (measured.length !== engine.torqueData.length ||
        measured.some((rpm, index) => !Number.isFinite(rpm) || rpm < 0 || (index > 0 && rpm <= measured[index - 1]))) {
      throw new SimulationError('The selected engine has invalid RPM sample data.');
    }
    return measured;
  }

  private enginePoint(engine: SimulationEngine, rpm: number, sampleRpms: number[]) {
    let upper = sampleRpms.findIndex(sample => sample >= rpm);
    if (upper < 0) {
      upper = sampleRpms.length - 1;
    }
    const lower = Math.max(0, upper - 1);
    const fraction = lower === upper ? 0 :
      Math.max(0, Math.min(1, (rpm - sampleRpms[lower]) / (sampleRpms[upper] - sampleRpms[lower])));
    const torque = engine.torqueData[lower] + (engine.torqueData[upper] - engine.torqueData[lower]) * fraction;
    return { rpm, torque, power: torque * rpm / 7030 };
  }

  run(
    engine: SimulationEngine,
    mode: SimulationMode,
    gearRatios: number[],
    finalDrive: number,
    selectedGear: number,
    initialSpeedKmh: number,
    vehicle: { weight: number; aero: number; rollingResistance: number; maximumAccG: number },
  ): SimulationResult {
    const sampleRpms = this.sampleRpms(engine);
    let speed = mode === 'sixStanding' ? 0 : initialSpeedKmh / 3.6;
    let distance = 0;
    let elapsedMs = 0;
    let gearIndex = mode === 'singleRolling' ? selectedGear : 0;
    const initialRpm = speed * 3.6 * gearRatios[gearIndex] * finalDrive / this.transmissionConstant;
    if (!Number.isFinite(initialRpm)) {
      throw new SimulationError('The selected settings produce an invalid engine speed.');
    }
    const points: SimulationPoint[] = [{
      time: 0, speed: speed * 3.6, distance: 0,
      rpm: initialRpm,
      gear: gearIndex + 1,
    }];

    while (distance < this.distanceMetres && elapsedMs < this.timeLimitMs) {
      let rpm = speed * 3.6 * gearRatios[gearIndex] * finalDrive / this.transmissionConstant;
      if (!Number.isFinite(rpm)) {
        throw new SimulationError('The selected settings produce an invalid engine speed.');
      }
      while (mode !== 'singleRolling' && rpm > engine.shiftRpm && gearIndex < gearRatios.length - 1) {
        gearIndex++;
        rpm = speed * 3.6 * gearRatios[gearIndex] * finalDrive / this.transmissionConstant;
        if (!Number.isFinite(rpm)) {
          throw new SimulationError('The selected settings produce an invalid engine speed.');
        }
      }

      elapsedMs += this.timeStepMs;
      const clutchSlip = elapsedMs < 1299 && speed < 10;
      const powerRpm = clutchSlip ? engine.maxRpm / 2 : rpm;
      const power = powerRpm > engine.maxRpm ? 0 : this.enginePoint(engine, powerRpm, sampleRpms).power;
      const acceleration = this.acceleration.getAccelerationCalc(
        speed, power, vehicle.weight, vehicle.aero, vehicle.rollingResistance, vehicle.maximumAccG,
      );
      if (!Number.isFinite(acceleration)) {
        throw new SimulationError('The simulation produced an invalid acceleration. Check the selected settings.');
      }
      let nextSpeed = Math.max(0, speed + acceleration * this.timeStepMs);
      const stepSeconds = this.timeStepMs / 1000;
      const distanceStep = (speed + nextSpeed) / 2 * stepSeconds;
      if (distance + distanceStep >= this.distanceMetres) {
        const remaining = this.distanceMetres - distance;
        const endSpeed = Math.sqrt(speed * speed + 2 * (nextSpeed - speed) * remaining / stepSeconds);
        const fraction = 2 * remaining / (stepSeconds * (speed + endSpeed));
        nextSpeed = endSpeed;
        elapsedMs -= this.timeStepMs * (1 - fraction);
        distance = this.distanceMetres;
      } else {
        distance += distanceStep;
      }
      speed = nextSpeed;
      points.push({
        time: elapsedMs / 1000, speed: speed * 3.6, distance,
        rpm: speed * 3.6 * gearRatios[gearIndex] * finalDrive / this.transmissionConstant,
        gear: gearIndex + 1,
      });
      if (speed === 0) {
        break;
      }
    }

    const completed = distance >= this.distanceMetres;
    return {
      engine: engine.label, mode, points, completed,
      stopReason: completed ? 'distance' : speed === 0 ? 'stopped' : 'timeLimit',
    };
  }
}
