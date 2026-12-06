import { CommonModule } from '@angular/common';
import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SimulationError, SimulationMode, SimulationResult, SimulationService } from '../../shared/services/simulation.service';
import { ResultDisplayComponent } from '../result-display/result-display.component';
@Component({
  selector: 'app-form-main',
  imports: [
    CommonModule,
    FormsModule,
    ResultDisplayComponent,
  ],
  templateUrl: './form-main.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './form-main.component.scss',
})
export class FormMainComponent implements OnInit {
  gearRatios: number[] = [2.66, 1.78, 1.3, 1.0, 0.74, 0.5];
  isDisabled = false;

  // For arrow enable/disable logic (optional, can be improved)
  gearLeftDisabled: boolean[] = [false, false, false, false, false, false];
  gearRightDisabled: boolean[] = [false, false, false, false, false, false];

  // Handlers for range input changes
  onGearChange(index: number, event: Event) {
    const input = event.target as HTMLInputElement;
    this.gearRatios[index] = input.valueAsNumber;
    this.clearResult();
  }

  // Arrow click handlers
  onArrowClick(index: number, direction: 'left' | 'right') {
    const step = 0.02;
    if (direction === 'left') {
      this.gearRatios[index] = Math.max(0.08, this.gearRatios[index] - step);
    } else {
      this.gearRatios[index] = Math.min(4, this.gearRatios[index] + step);
    }
    this.clearResult();
  }
  initialSpeedKmh = 20;
  finalDrive: number = 3.94;
  engines: any[] = [
    {
      label: 'Normal "700 ps"',
      effectiveMaxHp: '-',
      maxRpm: 6000,
      shiftRpm: 5700,
      torqueData: [
        621, 675, 721, 768, 804, 842, 875, 911, 934, 957, 978, 998, 1003, 1017,
        1039, 1023, 1005, 988, 978, 966, 944, 867, 789, 710,
      ],
      torqueLookupTable: [],
      powerLookupTable: [],
    },
    {
      label: 'Fat torque "675 ps"',
      effectiveMaxHp: '-',
      maxRpm: 6000,
      shiftRpm: 5450,
      torqueData: [
        731, 779, 816, 854, 888, 924, 948, 971, 992, 1012, 1018, 1032, 1054,
        1053, 1038, 1020, 1002, 992, 980, 958, 890, 830, 760, 680,
      ],
      torqueLookupTable: [],
      powerLookupTable: [],
    },
    {
      label: 'Flat torque "747 ps"',
      effectiveMaxHp: '-',
      maxRpm: 6000,
      shiftRpm: 6000,
      torqueData: [875, 875, 875, 875, 875, 875, 875],
      torqueLookupTable: [],
      powerLookupTable: [],
    },
    {
      label: 'Peaky torque "737 ps"',
      effectiveMaxHp: '-',
      maxRpm: 6000,
      shiftRpm: 6000,
      torqueData: [
        495, 551, 602, 654, 698, 745, 780, 816, 848, 883, 906, 928, 948, 967,
        972, 986, 1007, 992, 957, 948, 937, 926, 906, 782,
      ],
      torqueLookupTable: [],
      powerLookupTable: [],
    },
    {
      label: 'Peaky torque "748 ps"',
      effectiveMaxHp: '-',
      maxRpm: 6000,
      shiftRpm: 6000,
      torqueData: [
        503, 559, 611, 664, 709, 756, 792, 828, 861, 896, 920, 942, 962, 982,
        987, 1001, 1022, 1007, 972, 962, 951, 940, 920, 794,
      ],
      torqueLookupTable: [],
      powerLookupTable: [],
    },
    {
      label: 'Stock Viper GTS "~450 ps"',
      effectiveMaxHp: '-',
      maxRpm: 5750,
      shiftRpm: 5600,
      torqueData: [
        280, 330, 290, 300, 308, 315, 322, 338, 345, 354, 433, 544, 544, 561,
        584, 591, 612, 626, 618, 622, 612, 591, 578, 561, 527, 496,
      ],
      torqueLookupTable: [],
      powerLookupTable: [],
    },
    {
      label: 'BMW 320d 135 kW',
      effectiveMaxHp: '-',
      maxRpm: 5500,
      shiftRpm: 4400,
      rpmDataWIP: [],
      torqueData: [100, 100, 150, 270, 380, 370, 370, 350, 320, 270, 230, 200],
      psDataWIP: [],
    },
    {
      label: 'Porsche GT3 Cup 2009 "~410 ps"',
      effectiveMaxHp: '-',
      maxRpm: 8250,
      shiftRpm: 8250,
      rpmDataWIP: [
        2008, 2502, 3001, 3508, 4004, 4520, 5021, 5525, 6015, 6525, 7015, 7524,
        8011, 8263,
      ],
      torqueData: [
        222.6, 232.8, 249.6, 262.9, 262.4, 312.3, 342.2, 355.4, 382.5, 386.4,
        385.2, 382.9, 351.8, 340.7,
      ],
      psDataWIP: [
        63.7, 82.9, 106.6, 131.3, 149.6, 201.0, 244.6, 279.6, 327.6, 359.0,
        384.7, 410.2, 401.3, 400.9,
      ],
    },
    {
      label: 'Aprilia RS125 "~21 ps"',
      effectiveMaxHp: '-',
      maxRpm: 11250,
      shiftRpm: 10750,
      torqueData: [
        3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4.5, 5, 6.75, 7, 7,
        6.75, 7, 7, 7.5, 6.75, 7, 7.75, 8.5, 10.75, 11, 11.25, 11.5, 13, 13.25,
        13.5, 13.75, 13.25, 13, 14.25, 14.5, 14.5, 14.25, 12.5, 7, 4,
      ],
    },
    {
      label: 'Aprilia RS125 multiplied x10 "~213 ps"',
      effectiveMaxHp: '-',
      maxRpm: 11250,
      shiftRpm: 10750,
      torqueData: [
        30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 45, 50,
        67.5, 70, 70, 67.5, 70, 70, 75, 67.5, 70, 77.5, 85, 107.5, 110, 112.5,
        115, 130, 132.5, 135, 137.5, 132.5, 130, 142.5, 145, 145, 142.5, 125,
        70, 40,
      ],
    },
  ];
  carPresets: any[] = [
    {
      label: 'Viper fully-upgraded',
      weightKg: 1184,
      aeroCx: 0.35,
      rollingRes: 0.015,
      maximumAccG: 0.95,
    },
    {
      label: 'Viper base',
      weightKg: 1628,
      aeroCx: 0.35,
      rollingRes: 0.0125,
      maximumAccG: 0.775,
    },
    {
      label: 'Fiat OM 50',
      weightKg: 4900,
      aeroCx: 1.5,
      rollingRes: 0.03,
      maximumAccG: 0.6,
    },
    {
      label: 'Porsche GT3 cup 2009',
      weightKg: 1265,
      aeroCx: 2.04 * 0.4,
      rollingRes: 0.015,
      maximumAccG: 0.975,
    },
    {
      label: 'Bmw F31 320d',
      weightKg: 1500,
      aeroCx: 0.31,
      rollingRes: 0.013,
      maximumAccG: 0.9,
    },
  ];
  gearingPresets: any[] = [
    {
      name: 'Default',
      gearRatios: [2.66, 1.78, 1.3, 1.0, 0.74, 0.5],
      finalDrive: 3.07,
    },
    {
      name: 'VR 700 Dayton',
      gearRatios: [2.08, 1.48, 1.14, 0.92, 0.78, 0.72],
      finalDrive: 2.64,
    },
    {
      name: 'VR 700 Sunset Mesa',
      gearRatios: [1.88, 1.4, 1.1, 0.96, 0.86, 0.78],
      finalDrive: 3.1,
    },
    {
      name: 'Ibiza 1.6 75hp',
      gearRatios: [3.455, 1.955, 1.25, 0.891, 0.74, 0.5],
      finalDrive: 4,
    },
    {
      name: 'Rover 200vi',
      gearRatios: [3.167, 1.842, 1.308, 1.033, 0.765, 0.5],
      finalDrive: 4.2,
    },
    {
      name: 'Opel Astra 1.6',
      gearRatios: [3.4, 1.9, 1.2, 0.89, 0.7, 0.5],
      finalDrive: 3.74,
    },
    {
      name: 'Ibiza Cupra',
      gearRatios: [3.3, 1.944, 1.308, 1.029, 0.837, 0.5],
      finalDrive: 4,
    },
    {
      name: 'Fiat Croma jtd',
      gearRatios: [3.82, 2.05, 1.3, 0.96, 0.74, 0.61],
      finalDrive: 3.65,
    },
    {
      name: 'BMW 318d f31',
      gearRatios: [4.002, 2.109, 1.38, 1.0, 0.781, 0.645],
      finalDrive: 3.231,
    },
    {
      name: '911 GT3 2009',
      gearRatios: [3.16, 2.13, 1.72, 1.4, 1.13, 0.93],
      finalDrive: 4.0,
    },
  ];
  selectedEngineIndex: number = 0;
  selectedEngine: any = undefined;
  selectedBodyPresetIndex: number = 0;
  selectedBodyPreset: any = undefined;
  carSettingsWeightKg: number = -999;
  carSettingsAeroCx: number = -999;
  carSettingsRollingRes: number = -999;
  carSettingsMaximumAccelerationG: number = -999;
  selectedGearingPreset: any;
  selectedGearingPresetIndex: number = -999;
  simulationMode: SimulationMode = 'singleRolling';
  singleGear = 0;
  simulationResult: SimulationResult | null = null;
  simulationError = '';

  constructor(private simulationService: SimulationService) {}
  ngOnInit(): void {
    this.selectedEngine = this.engines[0];
    this.selectedBodyPreset = this.carPresets[0];
    this.updateCarSettings();
  }

  onEngineClick(index: number): void {
    this.selectedEngine = this.engines[index];
    this.selectedEngineIndex = index;
    this.clearResult();
  }

  clearResult(): void {
    this.simulationResult = null;
    this.simulationError = '';
  }

  runSimulation(): void {
    this.clearResult();
    if (!Number.isFinite(this.finalDrive) || this.finalDrive <= 0 ||
        (this.simulationMode !== 'sixStanding' &&
          (!Number.isFinite(this.initialSpeedKmh) || this.initialSpeedKmh <= 0))) {
      this.simulationError = 'Enter a positive final drive and, for rolling starts, a positive initial speed.';
      return;
    }

    try {
      this.simulationResult = this.simulationService.run(
        this.selectedEngine, this.simulationMode, this.gearRatios, this.finalDrive,
        this.singleGear, this.initialSpeedKmh, {
          weight: this.carSettingsWeightKg,
          aero: this.carSettingsAeroCx,
          rollingResistance: this.carSettingsRollingRes,
          maximumAccG: this.carSettingsMaximumAccelerationG,
        },
      );
    } catch (error) {
      if (!(error instanceof SimulationError)) {
        throw error;
      }
      this.simulationError = error.message;
    }
  }
  onCarBodyClick(e: Event, index: number): void {
    this.selectedBodyPreset = this.carPresets[index];
    this.selectedBodyPresetIndex = index;
    this.updateCarSettings();
  }

  onGearingPresetClick(index: number): void {
    this.selectedGearingPreset = this.gearingPresets[index];
    this.selectedGearingPresetIndex = index;
  }

  updateCarSettings() {
    this.carSettingsWeightKg = this.selectedBodyPreset.weightKg;
    this.carSettingsAeroCx = this.selectedBodyPreset.aeroCx;
    this.carSettingsRollingRes = this.selectedBodyPreset.rollingRes;
    this.carSettingsMaximumAccelerationG = this.selectedBodyPreset.maximumAccG;
  }

}
