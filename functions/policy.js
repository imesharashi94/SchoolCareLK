'use strict';
const crypto = require('node:crypto');
const SCHOOL_ID = 'school', AREA_ID = 'school-area';
const roles = ['student', 'moh', 'phm', 'phi', 'admin', 'cpo'];
const types = { physical: 'student_health_submissions', emotional: 'wellbeing_requests', safeguarding: 'safeguarding_requests' };
const statuses = ['submitted', 'assigned', 'under_review', 'follow_up', 'completed'];
const healthTopics = ['hair_scalp','skin','pain_discomfort','illness','other','unsure'];
function healthTopic(value = 'other') {
  const key = ({lice:'hair_scalp',rash:'skin'})[value] || value;
  if (!healthTopics.includes(key)) fail('invalid-argument');
  return key;
}
function fail(code = 'permission-denied', details) { const e = new Error(code); e.code = code; if(details)e.details=details; throw e; }
function text(value, max = 120, required = false) {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) fail('invalid-argument');
  return value.trim();
}
function ids(value = []) {
  if (!Array.isArray(value) || value.length > 30) fail('invalid-argument');
  return [...new Set(value.map(v => { v = text(v, 100, true); if (!/^[\w-]+$/.test(v)) fail('invalid-argument'); return v; }))];
}
function hash(value) { return crypto.createHash('sha256').update(value).digest('hex'); }
function admissionEmail(schoolId, admissionNo) { return `s.${hash(`${schoolId}|${admissionNo.trim().toLowerCase()}`).slice(0,40)}@schoolcare.invalid`; }
function inScope(user, record) { return (user.schoolIds || []).includes(record.schoolId) || (user.areaIds || []).includes(record.areaId); }
function canRead(user, record) {
  if (!user || !user.active || record.schemaVersion !== 2) return false;
  if (user.role === 'student') return user.uid === record.ownerUid;
  if (!inScope(user, record)) return false;
  if (record.type === 'safeguarding') return user.role === 'cpo' && record.assignedOfficerUid === user.uid;
  if (record.type === 'emotional') return ['moh','phm','phi'].includes(user.role) && user.wellbeingAuthorized === true && record.assignedOfficerUid === user.uid;
  return record.type === 'physical' && (user.role === 'moh' || (['phm','phi'].includes(user.role) && record.assignedOfficerUid === user.uid));
}
function canHandle(user, record) { return user?.role !== 'student' && canRead(user, record); }
function guardPrivilege(actor, target, next) {
  if (actor.role !== 'admin' || !actor.active) fail();
  const privilegedChange = target.role === 'admin' || next.role === 'admin' || next.canManageAdmins !== target.canManageAdmins;
  if (privilegedChange && !actor.canManageAdmins) fail();
  if (actor.uid === target.uid && (next.role !== target.role || next.active !== target.active || next.canManageAdmins !== target.canManageAdmins)) fail('failed-precondition');
}
module.exports = { SCHOOL_ID, AREA_ID, roles, types, statuses, healthTopics, healthTopic, fail, text, ids, hash, admissionEmail, inScope, canRead, canHandle, guardPrivilege };
