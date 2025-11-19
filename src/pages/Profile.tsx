import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiFetch from '../lib/api';

interface ProfileData {
  id: string;
  name: string;
  email: string;
  created_at?: string;
}

const Profile: React.FC = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await apiFetch('/auth/me');
        if (res.status === 401) {
          navigate('/login');
          return;
        }
        const payload = await res.json();
        if (!res.ok) {
          throw new Error(payload.message || 'Failed to load profile.');
        }
        if (!cancelled) {
          setProfile(payload);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load profile.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadProfile();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  return (
    <div className="flex h-full flex-1 flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Profile</h1>
        <p className="mt-1 text-sm text-gray-500">Manage your workspace profile details.</p>
      </div>

      <div className="max-w-lg rounded-2xl bg-white p-6 shadow-sm">
        {loading ? (
          <p className="text-sm text-gray-500">Loading profile…</p>
        ) : error ? (
          <p className="text-sm text-red-600">{error}</p>
        ) : profile ? (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Name</p>
              <p className="mt-1 text-sm text-gray-800">{profile.name}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Email</p>
              <p className="mt-1 text-sm text-gray-800">{profile.email}</p>
            </div>
            {profile.created_at && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Member since</p>
                <p className="mt-1 text-sm text-gray-800">
                  {new Date(profile.created_at).toLocaleDateString()}
                </p>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-gray-500">Profile not available.</p>
        )}
      </div>
    </div>
  );
};

export default Profile;
