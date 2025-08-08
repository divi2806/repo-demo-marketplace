import { Buffer } from 'buffer';

// Polyfill Buffer
window.Buffer = Buffer;

// Polyfill process
if (!window.process) {
  window.process = { env: {} } as any;
}

// Polyfill global
if (!window.global) {
  window.global = window;
} 