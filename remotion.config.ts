import { Config } from '@remotion/cli/config';
Config.setEntryPoint('./src/index.ts');
Config.setVideoImageFormat('jpeg');
// WebGL acelerado (necessário para as cenas 3D do modelo "historia")
Config.setChromiumOpenGlRenderer('angle');
