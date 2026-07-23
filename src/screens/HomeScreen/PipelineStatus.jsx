const STEPS = [
  { key: 'audio', label: 'Audio' },
  { key: 'thumbnail', label: 'Thumbnail' },
  { key: 'video', label: 'Video' },
  { key: 'upload', label: 'YouTube' },
];

export default function PipelineStatus({ status }) {
  return (
    <div className="pipeline-status">
      {STEPS.map((step, i) => {
        const nextStep = STEPS[i + 1];
        const stepDone = status[step.key] === 'done';
        const connectorDone = stepDone;
        const connectorActive =
          !connectorDone && (status[step.key] === 'active' || (nextStep && status[nextStep.key] === 'active'));

        return (
          <div className="pipeline-status__step" key={step.key}>
            <div className="pipeline-status__node">
              <span className={`pipeline-status__dot pipeline-status__dot--${status[step.key]}`}>
                {stepDone && <span className="pipeline-status__check">✓</span>}
                {status[step.key] === 'error' && <span className="pipeline-status__check">!</span>}
              </span>
              <span className="pipeline-status__label">{step.label}</span>
            </div>
            {nextStep && (
              <span
                className={`pipeline-status__connector${connectorDone ? ' pipeline-status__connector--done' : ''}${
                  connectorActive ? ' pipeline-status__connector--active' : ''
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
