import { useEffect, useState } from 'react';
import { announcementAPI } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import notify from '../utils/notify';
import { getErrorMessage } from '../utils/errors';
import { markSeen } from '../utils/announcements';
import { Board, PageBody } from '../components/Board';
import AnnouncementCard from '../components/AnnouncementCard';
import Spinner from '../components/Spinner';

function Announcements() {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const fetchAnnouncements = async () => {
    setLoading(true);
    setFailed(false);
    try {
      const response = await announcementAPI.getAll();
      setAnnouncements(response.data);
      markSeen(user.username, response.data);
    } catch (error) {
      setFailed(true);
      notify.error(getErrorMessage(error, 'Không thể tải thông báo'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  if (loading) return <Spinner />;

  return (
    <>
      <Board>
        <h1 className="page-title">Thông báo</h1>
        <p className="mt-2 text-board-muted">Tin từ người quản trị GPA Calculator.</p>
      </Board>
      <PageBody>
        {failed ? (
          <div className="sheet pt-4">
            <p className="text-fg-muted">Chưa tải được thông báo. Kiểm tra mạng rồi thử lại.</p>
            <button type="button" onClick={fetchAnnouncements} className="btn-secondary mt-3">
              Thử lại
            </button>
          </div>
        ) : announcements.length === 0 ? (
          <p className="sheet pt-4 text-fg-muted">Chưa có thông báo nào.</p>
        ) : (
          announcements.map((announcement) => (
            <AnnouncementCard key={announcement.id} announcement={announcement} />
          ))
        )}
      </PageBody>
    </>
  );
}

export default Announcements;
