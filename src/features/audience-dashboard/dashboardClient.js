const API_URL = import.meta.env.VITE_ML_SERVER_URL;

async function getJson(path) {
  const response = await fetch(`${API_URL}${path}`);
  if (!response.ok) throw new Error(`ML server request failed (${response.status})`);
  return response.json();
}

export const fetchKpis = () => getJson('/api/dashboard/kpis');
export const fetchIntentDistribution = () => getJson('/api/dashboard/intent-distribution');
export const fetchHoroscopeMonthly = () => getJson('/api/dashboard/horoscope-monthly');
export const fetchBirthCompleteness = () => getJson('/api/dashboard/birth-completeness');
export const fetchTopicTrend = () => getJson('/api/dashboard/topic-trend');
export const fetchChannelComparison = () => getJson('/api/dashboard/channel-comparison');
export const fetchVideoScatter = () => getJson('/api/dashboard/video-scatter');
export const fetchFunnel = () => getJson('/api/dashboard/funnel');
export const fetchHeatmap = () => getJson('/api/dashboard/heatmap');
export const fetchWordCloud = () => getJson('/api/dashboard/word-cloud');
export const fetchOpportunityMatrix = () => getJson('/api/dashboard/opportunity-matrix');
export const fetchTopQuestions = () => getJson('/api/dashboard/top-questions');
export const fetchEmotionDistribution = () => getJson('/api/dashboard/emotion-distribution');

export const fetchMarriageTopics = () => getJson('/api/marriage/topics');
export const fetchMarriageGaps = () => getJson('/api/marriage/gaps');
export const fetchHoroscopeGaps = () => getJson('/api/horoscope/gaps');
export const fetchHoroscopeRecommendation = () => getJson('/api/horoscope/recommendations');
export const fetchMarriageRecommendation = () => getJson('/api/marriage/recommendations');
export const fetchDemographicsOverview = () => getJson('/api/demographics/overview');
export const fetchDemographicsTopics = () => getJson('/api/demographics/topics');
export const fetchCommentIntelligenceSummary = () => getJson('/api/comment-intelligence/summary');
