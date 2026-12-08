import { Component } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MetricBlockBase } from '../metric-block-base';

@Component({
  selector: 'app-metric-block-4',
  imports: [NgTemplateOutlet],
  templateUrl: './metric-block-4.html',
  styleUrl: './metric-block-4.css',
})
export class MetricBlock4 extends MetricBlockBase {}