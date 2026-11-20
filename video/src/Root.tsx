import {Composition,Folder,Still} from 'remotion';
import {L01,L01Flow,L01Poster} from './lessons/L01';
import {L15,L15Pool,L15Poster} from './lessons/L15';
import {L20,L20Tools,L20Poster} from './lessons/L20';

export const RemotionRoot=()=> <>
  <Folder name="Lessons">
    <Composition id="L01" component={L01} width={1920} height={1080} fps={30} durationInFrames={2700}/>
    <Composition id="L15" component={L15} width={1920} height={1080} fps={30} durationInFrames={2520}/>
    <Composition id="L20" component={L20} width={1920} height={1080} fps={30} durationInFrames={2880}/>
  </Folder>
  <Folder name="Posters">
    <Still id="L01Poster" component={L01Poster} width={1920} height={1080}/>
    <Still id="L15Poster" component={L15Poster} width={1920} height={1080}/>
    <Still id="L20Poster" component={L20Poster} width={1920} height={1080}/>
  </Folder>
  <Folder name="Scenes">
    <Composition id="L01Flow" component={L01Flow} width={1920} height={1080} fps={30} durationInFrames={2700}/>
    <Composition id="L15Pool" component={L15Pool} width={1920} height={1080} fps={30} durationInFrames={2520}/>
    <Composition id="L20Tools" component={L20Tools} width={1920} height={1080} fps={30} durationInFrames={2880}/>
  </Folder>
</>;
