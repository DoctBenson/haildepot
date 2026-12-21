'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../../supabaseClient';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import BookingStatusActions from '../../../components/booking/BookingStatusActions';
import BookingChat from '../../../components/booking/BookingChat';
import { loginHref } from '../../../lib/returnTo';
import ReportButton from '../../../components/booking/ReportButton';
import AppShellPage from '../../../components/dashboard/AppShellPage';


function JobDetailsPageContent() {
  const { id } = useParams();
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [estimate, setEstimate] = useState(null);
  const [estimateLoading, setEstimateLoading] = useState(true);
  const [estimateError, setEstimateError] = useState('');

  useEffect(() => {
    async function loadJob() {
      setLoading(true);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push(loginHref(`/jobs/${id}`));
        return;
      }

      setUser(user);

      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .eq('id', id)
        .or(`customer_id.eq.${user.id},tradesperson_id.eq.${user.id}`)
        .single();

      if (error) {
        console.error('Failed to load job:', error);
        setBooking(null);
        setEstimateLoading(false);
      } else {
        setBooking(data);

        setEstimateLoading(true);
        setEstimateError('');

        const { data: estimates, error: estimateQueryError } = await supabase
          .from('estimates')
          .select(
            'id, booking_id, estimate_number, status, issue_date, expiry_date, currency, total'
          )
          .eq('booking_id', id)
          .order('id', { ascending: false })
          .limit(1);

        if (estimateQueryError) {
          console.error('Failed to load estimate:', estimateQueryError);
          setEstimate(null);
          setEstimateError('Unable to load the estimate. Please try again.');
        } else {
          setEstimate(estimates?.[0] || null);
        }

        setEstimateLoading(false);
      }

      setLoading(false);
    }

    if (id) {
      loadJob();
    }
  }, [id, router]);

  if (loading) {
    return (
      <div className="dashboard-content" style={{ padding: 0 }}>
        <p style={{ color: '#6B7280' }}>Loading job...</p>
      </div>
    );
  }

  if (!user || !booking) {
    return (
      <div className="dashboard-content" style={{ padding: 0 }}>
        <h1
          style={{
            margin: '0 0 8px',
            color: '#0B1F2A',
            fontSize: '1.8rem',
            fontWeight: '800',
          }}
        >
          Job not found
        </h1>

        <p style={{ color: '#6B7280', marginBottom: '20px' }}>
          This job could not be found or you do not have access to it.
        </p>

        <button
          type="button"
          onClick={() => router.push('/jobs')}
          style={{
            padding: '10px 18px',
            border: 'none',
            borderRadius: '8px',
            background: '#1F6F8B',
            color: 'white',
            fontWeight: '600',
            cursor: 'pointer',
          }}
        >
          Back to Jobs
        </button>
      </div>
    );
  }

  function handleBookingStatusChange(bookingId, newStatus) {
    setBooking((current) =>
      current && current.id === bookingId ? { ...current, status: newStatus } : current
    );
  }

  const isTradesperson = user.id === booking.tradesperson_id;
  const isCustomer = user.id === booking.customer_id;
  const customerCanViewEstimate =
    estimate && ['sent', 'approved', 'rejected', 'expired'].includes(estimate.status);

  return (
    <div className="dashboard-content" style={{ padding: 0 }}>
      <button
        type="button"
        onClick={() => router.push('/jobs')}
        style={{
          marginBottom: '24px',
          padding: 0,
          border: 'none',
          background: 'transparent',
          color: '#1F6F8B',
          fontWeight: '700',
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
        }}
      >
        <ArrowLeft size={16} aria-hidden="true" /> Back to Jobs
      </button>

      <div style={{ marginBottom: '32px' }}>
        <h1
          style={{
            margin: '0 0 8px',
            color: '#0B1F2A',
            fontSize: '1.8rem',
            fontWeight: '800',
          }}
        >
          Job Details
        </h1>

        <p style={{ margin: 0, color: '#6B7280' }}>
          Review the details and current status of this job.
        </p>
      </div>

      <div
        style={{
          background: 'white',
          borderRadius: '16px',
          padding: '24px',
          border: '1px solid #e5e7eb',
          marginBottom: '20px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '16px',
            flexWrap: 'wrap',
            marginBottom: '24px',
          }}
        >
          <div>
            <p
              style={{
                margin: '0 0 6px',
                color: '#6B7280',
                fontSize: '0.85rem',
                fontWeight: '600',
              }}
            >
              SERVICE
            </p>

            <h2
              style={{
                margin: 0,
                color: '#0B1F2A',
                fontSize: '1.35rem',
                fontWeight: '800',
              }}
            >
              {booking.service}
            </h2>
          </div>

          <BookingStatusActions
            booking={booking}
            currentUserId={user.id}
            onStatusChange={handleBookingStatusChange}
          />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '20px',
            marginBottom: '24px',
          }}
        >
          <div>
            <p
              style={{
                margin: '0 0 5px',
                color: '#6B7280',
                fontSize: '0.8rem',
                fontWeight: '600',
              }}
            >
              DATE
            </p>
            <p style={{ margin: 0, color: '#0B1F2A', fontWeight: '600' }}>
              {booking.date || 'Not specified'}
            </p>
          </div>

          <div>
            <p
              style={{
                margin: '0 0 5px',
                color: '#6B7280',
                fontSize: '0.8rem',
                fontWeight: '600',
              }}
            >
              LOCATION
            </p>
            <p style={{ margin: 0, color: '#0B1F2A', fontWeight: '600' }}>
              {booking.location || 'Not specified'}
            </p>
          </div>

          <div>
            <p
              style={{
                margin: '0 0 5px',
                color: '#6B7280',
                fontSize: '0.8rem',
                fontWeight: '600',
              }}
            >
              BOOKING ID
            </p>
            <p style={{ margin: 0, color: '#0B1F2A', fontWeight: '600' }}>
              #{booking.id}
            </p>
          </div>
        </div>

        <div
          style={{
            paddingTop: '20px',
            borderTop: '1px solid #e5e7eb',
          }}
        >
          <p
            style={{
              margin: '0 0 8px',
              color: '#6B7280',
              fontSize: '0.8rem',
              fontWeight: '600',
            }}
          >
            JOB DESCRIPTION
          </p>

          <p
            style={{
              margin: 0,
              color: '#374151',
              lineHeight: '1.6',
            }}
          >
            {booking.description || 'No description provided.'}
          </p>
        </div>
      </div>

      {booking.tradesperson_id && (
        <BookingChat
          bookingId={booking.id}
          bookingStatus={booking.status}
          currentUserId={user.id}
        />
      )}

      <div style={{ marginBottom: '20px' }}>
        {booking.tradesperson_id && booking.customer_id && (
          <ReportButton
            bookingId={booking.id}
            reportedUserId={isTradesperson ? booking.customer_id : booking.tradesperson_id}
            reportedLabel={isTradesperson ? 'the customer' : 'the tradesperson'}
          />
        )}
      </div>

      <div
        style={{
          background: 'white',
          borderRadius: '16px',
          padding: '24px',
          border: '1px solid #e5e7eb',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '16px',
            flexWrap: 'wrap',
            marginBottom: '16px',
          }}
        >
          <div>
            <h2
              style={{
                margin: '0 0 8px',
                color: '#0B1F2A',
                fontSize: '1.1rem',
                fontWeight: '800',
              }}
            >
              Estimates & Invoices
            </h2>

            <p
              style={{
                margin: 0,
                color: '#6B7280',
                fontSize: '0.9rem',
              }}
            >
              Financial documents for this job will appear here.
            </p>
          </div>

          {isTradesperson && !estimateLoading && !estimateError && !estimate && (
            <button
              type="button"
              onClick={() =>
                router.push(`/estimates/new?booking_id=${booking.id}`)
              }
              style={{
                padding: '10px 16px',
                border: 'none',
                borderRadius: '8px',
                background: '#1F6F8B',
                color: 'white',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              Create Estimate
            </button>
          )}
        </div>

        {estimateLoading ? (
          <p style={{ color: '#6B7280', fontSize: '0.9rem' }}>
            Loading estimate...
          </p>
        ) : estimateError ? (
          <p role="alert" style={{ color: '#b91c1c', fontSize: '0.9rem' }}>
            {estimateError}
          </p>
        ) : (
          (isTradesperson && estimate) ||
          (isCustomer && customerCanViewEstimate)
        ) ? (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '16px',
              flexWrap: 'wrap',
              padding: '16px',
              background: '#f9fafb',
              borderRadius: '10px',
            }}
          >
            <div>
              <p
                style={{
                  margin: '0 0 6px',
                  color: '#0B1F2A',
                  fontWeight: '700',
                }}
              >
                {estimate.estimate_number || `Estimate #${estimate.id}`}
              </p>
              <p style={{ margin: 0, color: '#6B7280', fontSize: '0.9rem' }}>
                Status: {estimate.status}
              </p>
            </div>

            <button
              type="button"
              onClick={() => router.push(`/estimates/${estimate.id}`)}
              style={{
                padding: '10px 16px',
                border: '1px solid #1F6F8B',
                borderRadius: '8px',
                background: 'white',
                color: '#1F6F8B',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              View Estimate
            </button>
          </div>
        ) : (
          <div
            style={{
              padding: '16px',
              background: '#f9fafb',
              borderRadius: '10px',
              color: '#6B7280',
              fontSize: '0.9rem',
            }}
          >
            No estimates or invoices yet.
          </div>
        )}
      </div>
    </div>
  );
}

export default function JobDetailsPage() {
  return (
    <AppShellPage title="Job Details">
      <JobDetailsPageContent />
    </AppShellPage>
  );
}
