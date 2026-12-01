declare module 'jsqr' {
  export interface JsQrOptions {
    inversionAttempts?: 'dontInvert' | 'onlyInvert' | 'attemptBoth' | 'invertFirst';
  }

  export interface JsQrLocation {
    topRightCorner: { x: number; y: number };
    topLeftCorner: { x: number; y: number };
    bottomRightCorner: { x: number; y: number };
    bottomLeftCorner: { x: number; y: number };
  }

  export interface JsQrResult {
    binaryData: number[];
    data: string;
    chunks: unknown[];
    version: number;
    location: JsQrLocation;
  }

  export default function jsQR(
    data: Uint8ClampedArray,
    width: number,
    height: number,
    options?: JsQrOptions,
  ): JsQrResult | null;
}
