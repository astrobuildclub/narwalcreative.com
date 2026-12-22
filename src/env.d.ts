// ./src/env.d.ts
/// <reference types="astro/client" />
/// <reference types="@sanity/astro/module" />

declare namespace App {
  interface Locals {
    // Gezet door src/middleware.ts
    visualEditing: boolean;
    indexable: boolean;
  }
}

// hls.js levert geen types mee voor de kleinere light-build; de API is dezelfde.
declare module 'hls.js/light' {
  export { default } from 'hls.js';
}
