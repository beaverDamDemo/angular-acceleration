import { TestBed } from '@angular/core/testing';
import { SimulationEngine, SimulationService } from './simulation.service';

describe('SimulationService', () => {
  let service: SimulationService;
  const engine: SimulationEngine = { label: 'Test', maxRpm: 6000, shiftRpm: 5000, torqueData: [200, 300, 180] };
  const gears = [2.66, 1.78, 1.3, 1, 0.74, 0.5];
  const vehicle = { weight: 1184, aero: 0.35, rollingResistance: 0.015, maximumAccG: 0.95 };

  beforeEach(() => {
    service = TestBed.inject(SimulationService);
  });

  it('produces finite engine curves including both endpoints', () => {
    const curves = service.engineCurves(engine);
    expect(curves[0]).toEqual({ rpm: 0, torque: 200, power: 0 });
    expect(curves[curves.length - 1].rpm).toBe(6000);
    expect(curves.every(point => Number.isFinite(point.torque) && Number.isFinite(point.power))).toBeTrue();
  });

  it('uses recorded RPMs, interpolates between them, and clamps outside their range', () => {
    const recorded: SimulationEngine = {
      label: 'Recorded', maxRpm: 7000, shiftRpm: 6000,
      rpmDataWIP: [2008, 2502, 6000], torqueData: [222.6, 232.8, 180],
    };
    const curves = service.engineCurves(recorded);
    expect(curves[0].torque).toBe(222.6);
    expect(curves.find(point => point.rpm === 2008)?.torque).toBe(222.6);
    expect(curves.find(point => point.rpm === 2502)?.torque).toBe(232.8);
    expect(curves.find(point => point.rpm === 2250)!.torque).toBeCloseTo(222.6 + 10.2 * 242 / 494);
    expect(curves[curves.length - 1].torque).toBe(180);

    const recordedRun = service.run(recorded, 'singleRolling', gears, 3.94, 1, 20, vehicle);
    const evenlySpacedRun = service.run({ ...recorded, rpmDataWIP: [] }, 'singleRolling', gears, 3.94, 1, 20, vehicle);
    expect(recordedRun.points[100].speed).not.toEqual(evenlySpacedRun.points[100].speed);
  });

  it('includes the exact power peak between torque samples', () => {
    const recorded: SimulationEngine = {
      label: 'Peak', maxRpm: 6000, shiftRpm: 6000,
      rpmDataWIP: [2000, 6000], torqueData: [400, 100],
    };
    const curves = service.engineCurves(recorded);
    const peak = curves.reduce((best, point) => point.power > best.power ? point : best);
    expect(peak.rpm).toBeCloseTo(3666.6667, 3);
  });

  it('rejects invalid recorded RPM samples', () => {
    expect(() => service.engineCurves({ ...engine, rpmDataWIP: [2000, 2000, 6000] }))
      .toThrowError('The selected engine has invalid RPM sample data.');
    expect(() => service.engineCurves({ ...engine, rpmDataWIP: [2000, 6000] }))
      .toThrowError('The selected engine has invalid RPM sample data.');
  });

  it('uses the selected single gear and its ratio', () => {
    const first = service.run(engine, 'singleRolling', gears, 3.94, 0, 20, vehicle);
    const second = service.run(engine, 'singleRolling', gears, 3.94, 1, 20, vehicle);
    expect(first.points.every(point => point.gear === 1)).toBeTrue();
    expect(second.points.every(point => point.gear === 2)).toBeTrue();
    expect(first.points[0].rpm).not.toEqual(second.points[0].rpm);
    expect(first.points[first.points.length - 1].time).not.toEqual(second.points[second.points.length - 1].time);
  });

  it('simulates rolling and standing starts with automatic shifts and finite data', () => {
    for (const mode of ['sixRolling', 'sixStanding'] as const) {
      const result = service.run(engine, mode, gears, 3.94, 0, 20, vehicle);
      expect(result.points[0].speed).toBe(mode === 'sixStanding' ? 0 : 20);
      expect(result.points.some(point => point.gear > 1)).toBeTrue();
      expect(result.points.every(point =>
        Number.isFinite(point.speed) && Number.isFinite(point.distance) && Number.isFinite(point.rpm)
      )).toBeTrue();
      expect(result.completed).toBeTrue();
      expect(result.points[result.points.length - 1].distance).toBe(1609);
    }
  });

  it('reports the time limit instead of treating an incomplete run as successful', () => {
    const noPower = { ...engine, torqueData: [0, 0, 0] };
    const noResistance = { ...vehicle, aero: 0, rollingResistance: 0 };
    const result = service.run(noPower, 'singleRolling', gears, 3.94, 0, 0.1, noResistance);
    expect(result.completed).toBeFalse();
    expect(result.stopReason).toBe('timeLimit');
    expect(result.points[result.points.length - 1].time).toBe(180);
  });
});
