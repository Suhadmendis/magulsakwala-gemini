import NewVideoForm from '../../features/new-video/NewVideoForm.jsx';
import AppTopBar from '../../shared/AppTopBar.jsx';

export default function NewVideoScreen() {
  return (
    <div className="dashboard-shell">
      <AppTopBar active="post" />
      <div className="new-video">
        <div className="new-video__form">
          <NewVideoForm />
        </div>
        <div className="new-video__preview" />
      </div>
    </div>
  );
}
