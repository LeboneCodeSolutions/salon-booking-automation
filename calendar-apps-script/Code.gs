/**
 * Google Calendar web app for the salon booking service.
 * Setup: script.google.com > New project > paste this > Project Settings > Script properties:
 *   SECRET = a long random string      CALENDAR_ID = your calendar id (or leave empty for the default calendar)
 * Deploy > New deployment > Web app > Execute as: Me, Who has access: Anyone.
 * Put the web app URL in the Supabase secret CALENDAR_WEBAPP_URL and SECRET in CALENDAR_SECRET.
 */
function doPost(e) {
  var props = PropertiesService.getScriptProperties();
  if (!e.parameter || e.parameter.secret !== props.getProperty('SECRET')) return out({ error: 'unauthorized' });
  var b = JSON.parse(e.postData.contents);
  var id = props.getProperty('CALENDAR_ID');
  var cal = id ? CalendarApp.getCalendarById(id) : CalendarApp.getDefaultCalendar();
  if (b.action === 'create') {
    var ev = cal.createEvent(b.title, new Date(b.start), new Date(b.end), { description: b.description || '' });
    return out({ eventId: ev.getId() });
  }
  if (b.action === 'update' && b.eventId) {
    var ev2 = cal.getEventById(b.eventId);
    if (ev2) { ev2.setTime(new Date(b.start), new Date(b.end)); ev2.setTitle(b.title); return out({ eventId: ev2.getId() }); }
    var ev3 = cal.createEvent(b.title, new Date(b.start), new Date(b.end), { description: b.description || '' });
    return out({ eventId: ev3.getId() });
  }
  if (b.action === 'delete' && b.eventId) {
    var ev4 = cal.getEventById(b.eventId);
    if (ev4) ev4.deleteEvent();
    return out({ deleted: true });
  }
  return out({ error: 'bad request' });
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
