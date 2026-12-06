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
});
