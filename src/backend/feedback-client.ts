import { supabase } from './auth-client';
import { PLAZAS } from '../world';

/**
 * "의견 보내기": one insert into public.feedback (supabase/schema.sql). Nobody can read the table from
 * the app, so no .select() here. uid and the timestamps are decided by the server's trigger.
 */
export const FEEDBACK_KINDS = ['bug', 'idea', 'note'] as const;
export type FeedbackKind = typeof FEEDBACK_KINDS[number];
export const BODY_MAX = 1000, CONTACT_MAX = 100;
export type FeedbackResult = 'ok' | 'too_soon' | 'daily_limit' | 'signin' | 'fail';
export interface Feedback { kind: FeedbackKind; body: string; contact: string; plaza: string; device: 'desktop' | 'phone' }

export async function sendFeedback(f: Feedback): Promise<FeedbackResult> {
  const body = f.body.trim().slice(0, BODY_MAX);
  if (!supabase || !FEEDBACK_KINDS.includes(f.kind) || !body) return 'fail';
  const contact = f.contact.replace(/\s+/g, ' ').trim().slice(0, CONTACT_MAX);
  const { error, status } = await supabase.from('feedback').insert({
    kind: f.kind, body, contact: contact || null, device: f.device,
    plaza: PLAZAS.some(p => p.id === f.plaza) ? f.plaza : null,
  });
  if (!error) return 'ok';
  if (error.message.includes('feedback_too_soon')) return 'too_soon';
  if (error.message.includes('feedback_daily_limit')) return 'daily_limit';
  if (error.message.includes('feedback_signin') || status === 401 || error.code === '42501') return 'signin';
  console.warn('feedback not sent', error.code, status); // codes only: the row holds what people wrote
  return 'fail';
}
