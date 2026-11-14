import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';

// loadFont participates in Remotion's render delay; a missing file fails loudly.
void loadFont({family:'CourseSans',url:staticFile('fonts/CourseSans.woff2'),weight:'100 900'});
