import { Component } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MetricBlockBase } from '../metric-block-base';

@Component({
  selector: 'app-metric-block',
  imports: [NgTemplateOutlet],
  templateUrl: './metric-block.html',
  styleUrl: './metric-block.css',
})
export class MetricBlock extends MetricBlockBase {}