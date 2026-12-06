import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, OnChanges } from '@angular/core';
import { Chart, ChartModule } from 'angular-highcharts';
import type Highcharts from 'highcharts/esm/highcharts.src';
import 'highcharts/esm/modules/accessibility.src';
import { SimulationEngine, SimulationPoint, SimulationResult, SimulationService } from '../../shared/services/simulation.service';

@Component({
  selector: 'app-result-display',
  imports: [CommonModule, ChartModule],
  templateUrl: './result-display.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './result-display.component.scss',
})
export class ResultDisplayComponent implements OnChanges {
  @Input() engine: SimulationEngine | null = null;
  @Input() result: SimulationResult | null = null;

  powerChart: Chart | null = null;
  torqueChart: Chart | null = null;
  speedChart: Chart | null = null;
  engineRows: { rpm: number; torque: number; power: number }[] = [];
  resultRows: SimulationPoint[] = [];
  peakPower: { rpm: number; power: number } | null = null;
  peakTorque: { rpm: number; torque: number } | null = null;
  shiftCount = 0;

  constructor(private readonly simulation: SimulationService) {}

  ngOnChanges(): void {
    if (this.engine) {
      const curves = this.simulation.engineCurves(this.engine);
      this.engineRows = curves.filter((point, index) => point.rpm % 1000 === 0 || index === curves.length - 1);
      this.peakPower = curves.reduce((peak, point) => point.power > peak.power ? point : peak);
      this.peakTorque = curves.reduce((peak, point) => point.torque > peak.torque ? point : peak);
      this.powerChart = this.lineChart('Power curve', 'Engine speed (rpm)', 'Power (PS)', '#b84719',
        curves.map(point => [point.rpm, point.power]),
        this.peakMarker(this.peakPower.rpm, this.peakPower.power, '#b84719'));
      this.torqueChart = this.lineChart('Torque curve', 'Engine speed (rpm)', 'Torque (Nm)', '#245d88',
        curves.map(point => [point.rpm, point.torque]),
        this.peakMarker(this.peakTorque.rpm, this.peakTorque.torque, '#245d88'));
    }

    if (this.result) {
      const points = this.result.points;
      const shifts = points.filter((point, index) => index > 0 && point.gear !== points[index - 1].gear);
      this.shiftCount = shifts.length;
      this.resultRows = points.filter((point, index) =>
        Math.round(point.time * 20) % 20 === 0 || index === points.length - 1 ||
        (index > 0 && point.gear !== points[index - 1].gear));
      this.speedChart = this.lineChart('Speed over time', 'Time (s)', 'Speed (km/h)', '#b84719',
        points.map(point => [point.time, point.speed]), {
          type: 'scatter',
          name: 'Shift',
          color: '#245d88',
          data: shifts.map(point => ({ x: point.time, y: point.speed, name: `G${point.gear}` })),
          marker: { enabled: true, radius: 5, lineWidth: 1, lineColor: '#fff' },
          dataLabels: { enabled: true, format: '{point.name}', y: -8, style: { fontSize: '11px' } },
          tooltip: { pointFormat: 'Shift to {point.name}<br/>Speed: <b>{point.y:.1f} km/h</b>' },
        });
    } else {
      this.resultRows = [];
      this.speedChart = null;
      this.shiftCount = 0;
    }
  }

  private peakMarker(rpm: number, value: number, color: string): Highcharts.SeriesScatterOptions {
    return {
      type: 'scatter',
      name: 'Peak',
      color,
      data: [[rpm, value]],
      marker: { enabled: true, radius: 5, lineWidth: 1, lineColor: '#fff' },
      dataLabels: { enabled: true, format: 'Peak', y: -8, style: { fontSize: '11px' } },
    };
  }

  private lineChart(title: string, xTitle: string, yTitle: string, color: string, data: number[][], marker: Highcharts.SeriesScatterOptions): Chart {
    return new Chart({
      chart: { type: 'line', height: 320, animation: false, style: { fontFamily: 'Roboto, sans-serif' } },
      title: { text: title, style: { fontSize: '17px', fontWeight: '600' } },
      xAxis: { min: 0, title: { text: xTitle }, labels: { style: { fontSize: '13px' } } },
      yAxis: { title: { text: yTitle }, min: 0, labels: { style: { fontSize: '13px' } } },
      legend: { enabled: false },
      plotOptions: { series: { animation: false, marker: { enabled: false } } },
      tooltip: { valueDecimals: 1 },
      series: [{ type: 'line', name: yTitle, color, data }, marker],
    });
  }
}
