import { useEffect, useState } from 'react';
import { fetchTopics, updateTopicStatus } from './topicsClient.js';
import { generateScriptWithOpenAI, OPENAI_SCRIPT_MODEL } from './openaiScriptClient.js';
// import { generateScriptWithGemini, GEMINI_SCRIPT_MODEL } from './geminiScriptClient.js';
import { createVideo, saveScriptResponse } from './scriptClient.js';

export default function GenerateScriptCard() {
  const [topics, setTopics] = useState(null);
  const [error, setError] = useState(null);
  const [generatingRef, setGeneratingRef] = useState(null);

  useEffect(() => {
    fetchTopics()
      .then(setTopics)
      .catch((err) => setError(err.message ?? 'Failed to load topics'));
  }, []);

  async function handleGenerateClick(topic) {
    setGeneratingRef(topic.reference);
    setError(null);
    try {
      const result = await generateScriptWithOpenAI(topic);
      await saveScriptResponse(topic.reference, OPENAI_SCRIPT_MODEL, result);
      await createVideo({
        topicRef: topic.reference,
        title: result.title,
        description: result.youtube_description,
        hook: result.hook,
        intro: result.intro,
        script: result.script,
        ending: result.ending,
        comment_cta: result.comment_cta,
      });
      await updateTopicStatus(topic.reference, 'reviewed');
    } catch (err) {
      setError(err.message ?? 'Failed to generate script');
    } finally {
      setGeneratingRef(null);
    }
  }

  return (
    <div className="script-panel">
      <div className="field-label">
        <span>Generate Script</span>
        {topics && <span className="field-label__count">{topics.length} topics</span>}
      </div>

      {error && <div className="alert">{error}</div>}

      {!error && !topics && <div className="script-empty">Loading...</div>}

      {topics && topics.length === 0 && <div className="script-empty">No topics yet.</div>}

      {topics && topics.length > 0 && (
        <div className="script-list">
          {topics.map((topic) => (
            <div key={topic.id} className="script-row">
              <span className="script-row__topic">{topic.reference}</span>
              <span className="script-row__topic">{topic.topic}</span>
              <span className="script-row__status">{topic.period ?? '-'}</span>
              <span className="script-row__status">{topic.status}</span>
              {topic.status === 'reviewed' ? (
                <button
                  className="script-row__proceed"
                  onClick={() => handleGenerateClick(topic)}
                  disabled={generatingRef === topic.reference}
                >
                  {generatingRef === topic.reference ? 'Generating...' : 'Generate'}
                </button>
              ) : (
                <span className="script-row__posted">-</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
