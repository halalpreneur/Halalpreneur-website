// Stops robots that send forms.
import { env } from 'cloudflare:workers';

/** Gives a message when this looks like a robot. Empty = fine. Nobody can fill the founder form in less than 15 seconds. */
export async function robotCheck(answers: Record<string, unknown>, humanToken: string, leastSeconds = 15): Promise<string> {
  // People can't see this field. Robots fill everything.
  if (answers['leave-empty']) return 'This looks like it came from a robot. If you are a person, please message me on Instagram.';

  const seconds = answers.seconds;
  if (typeof seconds !== 'number' || (seconds >= 0 && seconds < leastSeconds)) return 'That was very fast. Please wait a few seconds and tap Send again.';

  // Cloudflare Turnstile. It works as soon as both keys are there.
  if (env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY) {
    if (!humanToken) return 'Please wait for the “I am human” check above the button, then tap Send again.';
    try {
      const answer = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: humanToken }),
        signal: AbortSignal.timeout(8_000),
      });
      const { success } = await answer.json<{ success: boolean }>();
      if (!success) return 'The “I am human” check ran out. Please do it again and tap Send.';
    } catch {
      // Turnstile itself is down. A real founder should not lose the form because of that.
      console.error('Turnstile did not answer. The form was accepted without it.');
    }
  }
  return '';
}

/** False = this connection sent too many in one minute. The address is not saved anywhere. */
export async function notTooMany(request: Request, limit = env.FORM_LIMIT): Promise<boolean> {
  const { success } = await limit.limit({ key: request.headers.get('cf-connecting-ip') ?? 'test' });
  return success;
}
