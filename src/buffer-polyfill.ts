// Import buffer module
import { Buffer as BufferImplementation } from 'buffer';

// Fix for "Buffer is not defined" error
if (typeof window !== 'undefined') {
  window.Buffer = BufferImplementation;
  
  // Also add global and process
  window.global = window;
  if (!window.process) window.process = { env: {} } as any;
  
  // Check if Buffer actually works by testing the implementation
  try {
    const testBuffer = BufferImplementation.from('test');
    console.log('Buffer polyfill successfully loaded');
  } catch (e) {
    console.error('Buffer polyfill error:', e);
  }
}

// Export Buffer for direct usage in imports
export default BufferImplementation; 