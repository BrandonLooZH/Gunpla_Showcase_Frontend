export class C_PopUpButton {
  _Text: string;
  _Click: () => void;

  constructor(text: string, click: () => void = () => {}) {
    this._Text = text;
    this._Click = click;
  }
}
