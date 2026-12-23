import {meshSource} from '../../ground-models/scenes.js?v=ux-r451281r1';
// Add the approved Hole 2 pond and tee scenery to the original course survey.
import course, {about} from './course-data.js?v=ux-r451281r1';
import survey from '../../survey/hole-2-shared-pond.js?v=ux-r451281r1';
export {about};

const hole = course[2];
function point([along, right]) {
  return {x:.5 + (right - hole.source.mid) / hole.widthM, y:(hole.source.top - along) / hole.heightM};
}
function ring(points) {
  return points.map(p => { const {x,y} = point(p); return [x,y]; });
}
const surveyedTree = survey.trees.find(t => t.id === 'tee-channel-tree');
const location = point(surveyedTree.point);
const old = hole.featuredTrees.find(t => t.id === surveyedTree.id);
const revisedTree = {
  ...location, h:surveyedTree.height, r:(surveyedTree.radiusAlong + surveyedTree.radiusRight)/2,
  radiusAlong:surveyedTree.radiusAlong, radiusRight:surveyedTree.radiusRight,
  c:1, habit:surveyedTree.habit, canopyId:surveyedTree.canopyId
};
const shared = {
  ...hole, plateSuffix:'-shared-pond', plateQuery:'?v=ux-r451281r1',
  groundMesh:meshSource(2),
  rings:{...hole.rings, water:survey.waters.map(ring), gorse:survey.approachVegetation.map(g => ring(g.ring))},
  neighbouringSand:survey.contextBunkers.map(ring),
  featuredTrees:hole.featuredTrees.map(t => t.id === surveyedTree.id ? {...t, ...location} : t),
  trees:hole.trees.map(t => Math.hypot((t.x-old.x)*hole.widthM, (t.y-old.y)*hole.heightM) < .15 ? revisedTree : t)
};
export default {...course, 2:shared};
