'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  BadgeCheck,
  Clock3,
  ImagePlus,
  Loader2,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { supabase } from '../../supabaseClient';
import DashboardPage from '../../../components/dashboard/DashboardPage';
import { signOutToExplore } from '../../../lib/session';

const ID_TYPES = [
  { value: 'ghana_card', label: 'Ghana Card' },
  { value: 'passport', label: 'Passport' },
  { value: 'drivers_license', label: "Driver's licence" },
  { value: 'voters_id', label: "Voter's ID" },
];

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_WORK_PHOTOS = 5;

const card = {
  background: 'white',
  borderRadius: '16px',
  padding: '24px',
  border: '1px solid #e5e7eb',
  marginBottom: '20px',
};

const labelStyle = {
  display: 'block',
  margin: '0 0 6px',
  color: '#0B1F2A',
  fontWeight: '700',
  fontSize: '0.9rem',
};

const inputStyle = {
  width: '100%',
  padding: '10px 12px',
  border: '1px solid #d1d5db',
  borderRadius: '8px',
  fontSize: '0.95rem',
  background: 'white',
  boxSizing: 'border-box',
};

function extensionOf(file) {
  if (file.type === 'image/png') return 'png';
  if (file.type === 'image/webp') return 'webp';
  return 'jpg';
}

function checkFile(file, label) {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return `${label} must be a JPG, PNG or WebP image.`;
  }
  if (file.size > MAX_BYTES) {
    return `${label} is larger than 5 MB. Please choose a smaller photo.`;
  }
  return '';
}

export default function VerificationPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [idType, setIdType] = useState('ghana_card');
  const [idFile, setIdFile] = useState(null);
  const [workFiles, setWorkFiles] = useState([]);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    if (!authUser) {
      router.push('/login');
      return;
    }

    setUser(authUser);

    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('full_name, role, is_verified')
      .eq('id', authUser.id)
      .single();

    if (profileError) {
      console.error('Failed to load profile:', profileError);
      setLoadError('Could not load your profile. Please refresh the page.');
      setLoading(false);
      return;
    }

    setProfile(profileData);

    const { data: requests, error: requestError } = await supabase
      .from('verification_requests')
      .select('id, status, rejection_reason, created_at, reviewed_at')
      .eq('tradesperson_id', authUser.id)
      .order('created_at', { ascending: false })
      .limit(1);

    if (requestError) {
      console.error('Failed to load verification request:', requestError);
      setLoadError('Could not load your verification status. Please refresh the page.');
    } else {
      setRequest(requests?.[0] || null);
    }

    setLoading(false);
  }, [router]);

  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);

  async function handleLogout() {
    await signOutToExplore();
  }

  function handleWorkFiles(event) {
    const picked = Array.from(event.target.files || []);
    setWorkFiles(picked.slice(0, MAX_WORK_PHOTOS));
    if (picked.length > MAX_WORK_PHOTOS) {
      setFormError(`Only the first ${MAX_WORK_PHOTOS} work photos were kept.`);
    } else {
      setFormError('');
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    if (!idFile) {
      setFormError('Please add a clear photo of your ID.');
      return;
    }
    if (workFiles.length === 0) {
      setFormError('Please add at least one photo of your past work.');
      return;
    }

    const idProblem = checkFile(idFile, 'Your ID photo');
    if (idProblem) {
      setFormError(idProblem);
      return;
    }
    for (const file of workFiles) {
      const problem = checkFile(file, `"${file.name}"`);
      if (problem) {
        setFormError(problem);
        return;
      }
    }

    setSubmitting(true);

    try {
      const stamp = Date.now();
      const idPath = `${user.id}/${stamp}-id.${extensionOf(idFile)}`;

      const { error: idUploadError } = await supabase.storage
        .from('verification-docs')
        .upload(idPath, idFile, { contentType: idFile.type });
      if (idUploadError) throw idUploadError;

      const workPaths = [];
      for (let index = 0; index < workFiles.length; index += 1) {
        const file = workFiles[index];
        const path = `${user.id}/${stamp}-work-${index + 1}.${extensionOf(file)}`;
        const { error: workUploadError } = await supabase.storage
          .from('verification-docs')
          .upload(path, file, { contentType: file.type });
        if (workUploadError) throw workUploadError;
        workPaths.push(path);
      }

      const { error: insertError } = await supabase.from('verification_requests').insert({
        tradesperson_id: user.id,
        id_document_type: idType,
        id_document_path: idPath,
        work_photo_paths: workPaths,
        note: note.trim() || null,
      });
      if (insertError) throw insertError;

      setIdFile(null);
      setWorkFiles([]);
      setNote('');
      await load();
    } catch (error) {
      console.error('Verification submit failed:', error);
      if (error?.code === '23505') {
        setFormError('You already have a request waiting for review.');
      } else {
        setFormError('Could not submit your documents. Please check your connection and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  const isPending = request?.status === 'pending';
  const wasRejected = request?.status === 'rejected';

  return (
    <DashboardPage title="Verification" userName={profile?.full_name} onLogout={handleLogout}>
      <div style={{ width: '100%', maxWidth: '760px', margin: '0 auto' }}>
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{ margin: '0 0 6px', fontSize: '1.8rem', fontWeight: '800', color: '#0B1F2A' }}>
            Get verified
          </h1>
          <p style={{ margin: 0, color: '#6B7280', fontSize: '0.95rem' }}>
            Verified tradespeople show a badge on their profile and are trusted more by customers.
          </p>
        </div>

        {loading ? (
          <p style={{ color: '#6B7280' }}>Loading...</p>
        ) : loadError ? (
          <p role="alert" style={{ color: '#B91C1C' }}>{loadError}</p>
        ) : profile?.role !== 'tradesperson' ? (
          <div style={card}>
            <p style={{ margin: 0, color: '#374151' }}>
              Verification is for tradesperson accounts.
            </p>
          </div>
        ) : profile?.is_verified ? (
          <div style={{ ...card, display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
            <BadgeCheck size={28} color="#166534" aria-hidden="true" />
            <div>
              <h2 style={{ margin: '0 0 4px', fontSize: '1.1rem', color: '#0B1F2A' }}>You are verified</h2>
              <p style={{ margin: 0, color: '#6B7280' }}>
                A Verified badge shows on your profile and in the marketplace.
              </p>
            </div>
          </div>
        ) : (
          <>
            {isPending && (
              <div style={{ ...card, display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                <Clock3 size={28} color="#B45309" aria-hidden="true" />
                <div>
                  <h2 style={{ margin: '0 0 4px', fontSize: '1.1rem', color: '#0B1F2A' }}>Under review</h2>
                  <p style={{ margin: 0, color: '#6B7280' }}>
                    We received your documents on{' '}
                    {new Date(request.created_at).toLocaleDateString([], {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                    . You will get a notification as soon as they are reviewed.
                  </p>
                </div>
              </div>
            )}

            {wasRejected && (
              <div
                role="status"
                style={{ ...card, display: 'flex', gap: '14px', alignItems: 'flex-start', borderColor: '#FCA5A5' }}
              >
                <XCircle size={28} color="#B91C1C" aria-hidden="true" />
                <div>
                  <h2 style={{ margin: '0 0 4px', fontSize: '1.1rem', color: '#0B1F2A' }}>
                    Your last request was not approved
                  </h2>
                  <p style={{ margin: 0, color: '#374151' }}>
                    Reason: {request.rejection_reason || 'No reason given.'}
                  </p>
                  <p style={{ margin: '6px 0 0', color: '#6B7280', fontSize: '0.9rem' }}>
                    You can submit new documents below.
                  </p>
                </div>
              </div>
            )}

            {!isPending && (
              <form onSubmit={handleSubmit} style={card}>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '6px' }}>
                  <ShieldCheck size={22} color="#1F6F8B" aria-hidden="true" />
                  <h2 style={{ margin: 0, fontSize: '1.1rem', color: '#0B1F2A' }}>Submit your documents</h2>
                </div>
                <p style={{ margin: '0 0 20px', color: '#6B7280', fontSize: '0.9rem', lineHeight: 1.5 }}>
                  Your ID and photos are stored privately. Only the HailDepot review team can see
                  them, and they are never shown on your profile.
                </p>

                <div style={{ marginBottom: '18px' }}>
                  <label htmlFor="id-type" style={labelStyle}>Type of ID</label>
                  <select
                    id="id-type"
                    value={idType}
                    onChange={(event) => setIdType(event.target.value)}
                    style={inputStyle}
                  >
                    {ID_TYPES.map((item) => (
                      <option key={item.value} value={item.value}>{item.label}</option>
                    ))}
                  </select>
                </div>

                <div style={{ marginBottom: '18px' }}>
                  <label htmlFor="id-photo" style={labelStyle}>Photo of your ID (front)</label>
                  <input
                    id="id-photo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => setIdFile(event.target.files?.[0] || null)}
                    style={inputStyle}
                  />
                  <p style={{ margin: '6px 0 0', color: '#6B7280', fontSize: '0.8rem' }}>
                    Make sure the name and photo are clear. JPG, PNG or WebP, up to 5 MB.
                  </p>
                </div>

                <div style={{ marginBottom: '18px' }}>
                  <label htmlFor="work-photos" style={labelStyle}>
                    Photos of your past work (1 to {MAX_WORK_PHOTOS})
                  </label>
                  <input
                    id="work-photos"
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleWorkFiles}
                    style={inputStyle}
                  />
                  {workFiles.length > 0 && (
                    <p style={{ margin: '6px 0 0', color: '#374151', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <ImagePlus size={14} aria-hidden="true" />
                      {workFiles.length} photo{workFiles.length === 1 ? '' : 's'} selected
                    </p>
                  )}
                </div>

                <div style={{ marginBottom: '20px' }}>
                  <label htmlFor="verify-note" style={labelStyle}>Anything we should know (optional)</label>
                  <textarea
                    id="verify-note"
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    maxLength={1000}
                    rows={3}
                    style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }}
                  />
                </div>

                {formError && (
                  <p
                    role="alert"
                    style={{ margin: '0 0 16px', color: '#B91C1C', fontSize: '0.9rem', display: 'flex', gap: '6px', alignItems: 'center' }}
                  >
                    <AlertTriangle size={16} aria-hidden="true" /> {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: '11px 20px',
                    border: 'none',
                    borderRadius: '8px',
                    background: submitting ? '#9CA3AF' : '#1F6F8B',
                    color: 'white',
                    fontWeight: '700',
                    cursor: submitting ? 'not-allowed' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  {submitting && <Loader2 size={16} className="hd-spin" aria-hidden="true" />}
                  {submitting ? 'Uploading...' : 'Submit for review'}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </DashboardPage>
  );
}
