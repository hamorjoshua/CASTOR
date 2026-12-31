import {investigate} from './inquiry.js';

self.onmessage = ({data}) => self.postMessage(investigate(data));
