export class Hata extends Error {
  constructor(durum, kod) {
    super(kod);
    this.durum = durum;
  }
}
