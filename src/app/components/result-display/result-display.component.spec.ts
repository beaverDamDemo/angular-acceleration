import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ResultDisplayComponent } from './result-display.component';

describe('ResultDisplayComponent', () => {
  let component: ResultDisplayComponent;
  let fixture: ComponentFixture<ResultDisplayComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ResultDisplayComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ResultDisplayComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('marks power and torque peaks and includes shift samples in the results table', () => {
    fixture.componentRef.setInput('engine', {
      label: 'Test', maxRpm: 6000, shiftRpm: 5000,
      rpmDataWIP: [2000, 6000], torqueData: [400, 100],
    });
    fixture.componentRef.setInput('result', {
      engine: 'Test', mode: 'sixStanding', completed: true, stopReason: 'distance',
      points: [
        { time: 0, speed: 0, distance: 0, rpm: 0, gear: 1 },
        { time: 0.05, speed: 10, distance: 1, rpm: 5000, gear: 2 },
        { time: 1, speed: 30, distance: 10, rpm: 4000, gear: 2 },
      ],
    });
    fixture.detectChanges();

    expect(component.peakPower?.rpm).toBeCloseTo(3666.6667, 3);
    expect(component.peakTorque?.torque).toBe(400);
    expect(component.shiftCount).toBe(1);
    expect(component.resultRows.map(row => row.time)).toEqual([0, 0.05, 1]);
    expect(component.powerChart?.ref?.series[1].points[0].x).toBeCloseTo(3666.6667, 3);
    expect(component.speedChart?.ref?.series[1].points[0].name).toBe('G2');
  });
});
