import { useState } from 'react';
import GenerateScriptCard from '../../features/generate-script/GenerateScriptCard.jsx';
import StatusLegend from '../../features/generate-script/StatusLegend.jsx';
import FieldGuide from '../../features/generate-script/FieldGuide.jsx';
import TopicJsonImporter from '../../features/generate-script/TopicJsonImporter.jsx';

export default function GenerateScriptScreen() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div className="app-shell generate-script-shell">
      <div className="generate-script-shell__col">
        <StatusLegend />
        <FieldGuide />
      </div>

      <div className="generate-script-shell__col generate-script-shell__col--center">
        <GenerateScriptCard key={refreshKey} />
      </div>

      <div className="generate-script-shell__col">
        <TopicJsonImporter onInserted={() => setRefreshKey((k) => k + 1)} />
      </div>
    </div>
  );
}
