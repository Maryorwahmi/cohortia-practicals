export async function resolveCourseNarratorVoice(
  _courseId: string,
  voices: SpeechSynthesisVoice[],
): Promise<SpeechSynthesisVoice | null> {
  return voices.find((voice) => /^en(?:-|_)/i.test(voice.lang)) || voices[0] || null;
}
