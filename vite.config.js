import {defineConfig} from 'vite';
import {frame} from './src/frame/plugin.ts';

export default defineConfig({
  plugins: [frame({
    name: 'Two Consuls',
    shortName: 'Two Consuls',
    description: 'Share command of one army. Secure four towns in a twelve-day campaign.',
    bar: '#f3e4c5',
    paper: '#f2e2c3',
  })],
});
