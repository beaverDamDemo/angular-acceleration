import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FormMainComponent } from './form-main.component';

describe('FormMainComponent', () => {
  let component: FormMainComponent;
  let fixture: ComponentFixture<FormMainComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormMainComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FormMainComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('updates and displays a gear ratio using the adjustment buttons', async () => {
    const element = fixture.nativeElement as HTMLElement;
    const slider = element.querySelector<HTMLInputElement>('#customRange_0')!;
    const increase = element.querySelector<HTMLButtonElement>('[aria-label="Increase gear 1 ratio"]')!;

    increase.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(Number(slider.value)).toBeCloseTo(2.68);
    expect(element.querySelector('output')?.textContent?.trim()).toBe('2.68');
    expect(element.querySelector('#customRange_0')).toBe(slider);
  });

  it('disables gear adjustments at the slider limits', () => {
    component.gearRatios[0] = 0.08;
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const decrease = element.querySelector<HTMLButtonElement>('[aria-label="Decrease gear 1 ratio"]')!;
    expect(decrease.disabled).toBeTrue();

    component.gearRatios[0] = 4;
    fixture.detectChanges();
    const increase = element.querySelector<HTMLButtonElement>('[aria-label="Increase gear 1 ratio"]')!;
    expect(increase.disabled).toBeTrue();
  });

  it('runs immediately and clears stale results when settings change', () => {
    component.runSimulation();
    fixture.detectChanges();
    expect(component.simulationResult).not.toBeNull();
    expect(component.simulationResult?.points.every(point => Number.isFinite(point.speed))).toBeTrue();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector<HTMLAnchorElement>('.results-link')?.getAttribute('href')).toBe('#results-heading');

    component.onArrowClick(0, 'right');
    fixture.detectChanges();
    expect(component.simulationResult).toBeNull();
    expect(element.querySelector('.results-link')).toBeNull();
  });

  it('reports invalid simulation inputs instead of running', () => {
    component.finalDrive = 0;
    component.runSimulation();
    expect(component.simulationResult).toBeNull();
    expect(component.simulationError).toContain('positive final drive');
  });
});
