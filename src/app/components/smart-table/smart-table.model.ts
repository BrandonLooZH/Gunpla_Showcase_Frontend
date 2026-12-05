import { TemplateRef } from '@angular/core';

export class C_DisplayField {
  _ColumnName: string;
  _ColumnValue: string;
  _Template?: TemplateRef<any>; // optional custom cell template

  constructor(columnName: string, columnValue: string, template?: TemplateRef<any>) {
    this._ColumnName = columnName;
    this._ColumnValue = columnValue;
    this._Template = template;
  }
}

export class C_SmartTableButton {
  _Text: string;
  _Permission: string;
  _Click: () => void;

  constructor(text: string, permission: string, click: () => void = () => {}) {
    this._Text = text;
    this._Permission = permission;
    this._Click = click;
  }
}

export class C_SmartTableMenuItem {
  label: string;
  icon: any;
  danger?: boolean;
  action: () => void;

  constructor(options: { label: string; icon: any; danger?: boolean; action: () => void }) {
    this.label = options.label;
    this.icon = options.icon;
    this.danger = options.danger ?? false;
    this.action = options.action;
  }
}
