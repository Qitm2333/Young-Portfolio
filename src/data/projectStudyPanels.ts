/** Concise diagram labels. Full implementation details live in the case prose. */
export const PROJECT_STUDY_PANELS = {
  'quality-flow': {
    project: 'Quality', title: 'From reference to review.', accent: '#39764e',
    stages: [
      { title: 'Find', detail: 'Filter by model, view and part.', icon: 'images' },
      { title: 'Collect', detail: 'Group references around a question.', icon: 'collection' },
      { title: 'Discuss', detail: 'Bring collection context into AI.', icon: 'conversation' },
      { title: 'Review', detail: 'Generate a comparison report.', icon: 'report' },
    ],
  },
  'ruralit-service': {
    project: 'Ruralit', title: 'One card. More connections.', accent: '#bd4b28',
    stages: [
      { title: 'Learn', detail: 'Try a dance in the app.', icon: 'play' },
      { title: 'Share', detail: 'A parent Mini Program concept.', icon: 'conversation' },
      { title: 'Meet', detail: 'Exchange physical cards with friends.', icon: 'cards' },
    ],
  },
  'ruralit-recognition': {
    project: 'Ruralit', title: 'Look. Compare. Confirm.', accent: '#bd4b28',
    stages: [
      { title: 'Frame', detail: 'Crop the central camera region.', icon: 'crop' },
      { title: 'Normalize', detail: 'Reduce brightness variation.', icon: 'histogram' },
      { title: 'Compare', detail: 'Rank five reference histograms.', icon: 'compare' },
      { title: 'Confirm', detail: 'Wait for 2–3 consecutive matches.', icon: 'check' },
    ],
  },
  'motion-workflow': {
    project: 'MotionWorkbench', title: 'Code. Apply. Adjust.', accent: '#4d50d7',
    stages: [
      { title: 'Code', detail: 'Keep source and assets editable.', icon: 'code' },
      { title: 'Apply', detail: 'Compile a new preview snapshot.', icon: 'play' },
      { title: 'Adjust', detail: 'Tune exposed parameters live.', icon: 'curve' },
    ],
  },
  'motion-boundaries': {
    project: 'MotionWorkbench', title: 'Save the project. Rebuild the preview.', accent: '#4d50d7',
    stages: [
      { title: 'Project', detail: 'Source, assets, manifest and curves.', icon: 'collection' },
      { title: 'Transform', detail: 'Validate and update immutably.', icon: 'code' },
      { title: 'Runtime', detail: 'Compile, instantiate and dispose.', icon: 'play' },
      { title: 'Save', detail: 'Folders, bundles and local drafts.', icon: 'save' },
    ],
  },
  'embedded-workflow': {
    project: 'OP-Embedded-Studio', title: 'From canvas to device.', accent: '#1167d8',
    stages: [
      { title: 'Select', detail: 'Start with a Frame or image.', icon: 'images' },
      { title: 'Fit', detail: 'Set the screen profile and crop.', icon: 'crop' },
      { title: 'Encode', detail: 'Convert pixels to RGB565.', icon: 'pixels' },
      { title: 'Deploy', detail: 'Check firmware. Transfer by USB or BLE.', icon: 'device' },
    ],
  },
} as const;

export type ProjectStudyPanelId = keyof typeof PROJECT_STUDY_PANELS;
export type StudyIcon = typeof PROJECT_STUDY_PANELS[ProjectStudyPanelId]['stages'][number]['icon'];
