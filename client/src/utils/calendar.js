/**
 * Generate and download an RFC 5545 .ics calendar file for a property visit reminder
 */
const escapeIcsText = (value) => {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
};

const pad = (n) => String(n).padStart(2, '0');

const toLocalIcsStamp = (dateObj) => {
  return `${dateObj.getFullYear()}${pad(dateObj.getMonth() + 1)}${pad(dateObj.getDate())}T${pad(dateObj.getHours())}${pad(dateObj.getMinutes())}00`;
};

export const downloadVisitIcs = ({ property, preferredDate, visitorName }) => {
  if (!property) return;

  const baseDate = preferredDate ? new Date(`${preferredDate}T10:00:00`) : new Date(Date.now() + 24 * 60 * 60 * 1000);
  if (isNaN(baseDate.getTime())) return;

  // Default 10:00 AM - 11:00 AM visit slot if time wasn't picked
  if (!preferredDate) {
    baseDate.setHours(10, 0, 0, 0);
  }
  const endDate = new Date(baseDate.getTime() + 60 * 60 * 1000);

  const location = [property.locality, property.city, property.state].filter(Boolean).join(', ');
  const summary = `Property Visit: ${property.title}`;
  const description = [
    `Scheduled visit reminder from RentoGo`,
    visitorName ? `Visitor: ${visitorName}` : null,
    `Listing: ${property.title}`,
    `Location: ${location}`,
    typeof window !== 'undefined' ? `Link: ${window.location.href}` : null
  ]
    .filter(Boolean)
    .join('\n');

  const nowStamp = toLocalIcsStamp(new Date());
  const uid = `rentogo-visit-${property._id}-${Date.now()}@rentogo.local`;

  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//RentoGo//Visit Reminder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${toLocalIcsStamp(baseDate)}`,
    `DTEND:${toLocalIcsStamp(endDate)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR'
  ];

  const blob = new Blob([icsLines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `rentogo-visit-${(property.city || 'property').toLowerCase().replace(/\s+/g, '-')}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
