"use client";

import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { cn } from "@workspace/ui/lib/utils";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  Mail,
  Phone,
  Play,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import type {
  Blank,
  DiscQuestion,
  GiftQuestion,
  ManualSection,
  StepNumber,
} from "./content";
import {
  CHURCH_OFFICE,
  COMPLETION_FORM_URL,
  content,
  DISC_SCALE,
  driveDirectVideoUrl,
  driveViewUrl,
  FORM_LINKS,
  getStep,
  getStepBlanks,
  GIFT_SCALE,
  STEP_VIDEOS,
  STEPS,
} from "./content";

type View = "home" | "step1" | "step2" | "step3" | "step4" | "next";

/** localStorage key for a visitor's Discover Track progress (8 points:
 * 4 teaching videos + 4 manual sections). Survives reloads on the same
 * device and browser; nothing is sent to the church until the visitor
 * submits a form. */
const STORAGE_KEY = "discover-track-progress-v1";

interface SavedProgress {
  blankAnswers?: Record<string, string>;
  discAnswers?: Record<string, number>;
  giftAnswers?: Record<string, number>;
  purposeServe?: string;
  purposeBy?: string;
  declarationAffirmed?: boolean;
  declarationName?: string;
  declarationDate?: string;
  selectedTeams?: string[];
  watchedVideos?: Record<number, boolean>;
  visitedNext?: boolean;
}

function normalizeAnswer(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function isCorrect(blank: Blank, value: string): boolean {
  return normalizeAnswer(value) === normalizeAnswer(blank.answer);
}

function Paragraphs({ text }: { text: string }): React.JSX.Element {
  return (
    <>
      {text.split("\n\n").map((paragraph, index) => (
        <p
          key={`para-${index}`}
          className="text-base leading-relaxed text-muted-foreground"
        >
          {paragraph}
        </p>
      ))}
    </>
  );
}

function BlankField({
  blank,
  value,
  onChange,
  graded,
}: {
  blank: Blank;
  value: string;
  onChange: (value: string) => void;
  graded: boolean;
}): React.JSX.Element {
  const correct = graded && value.trim() !== "" && isCorrect(blank, value);
  const wrong = graded && (value.trim() === "" || !isCorrect(blank, value));
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <label
        htmlFor={`blank-${blank.id}`}
        className="flex flex-wrap items-center gap-2 text-sm leading-6"
      >
        {blank.before && (
          <span className="text-foreground">{blank.before}</span>
        )}
        <Input
          id={`blank-${blank.id}`}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Type your answer"
          aria-label={`Fill in the blank: ${blank.before} ${blank.after}`}
          className={cn(
            "w-56 max-w-full",
            correct && "border-green-600 ring-1 ring-green-600",
            wrong && "border-destructive ring-1 ring-destructive",
          )}
        />
        {blank.after && <span className="text-foreground">{blank.after}</span>}
      </label>
      {graded && (
        <p className="mt-2 flex items-center gap-1 text-sm font-medium">
          {correct ? (
            <span className="flex items-center gap-1 text-green-700">
              <Check className="size-4" aria-hidden /> Correct
            </span>
          ) : (
            <span className="flex items-center gap-1 text-destructive">
              <X className="size-4" aria-hidden /> Answer: {blank.answer}
            </span>
          )}
        </p>
      )}
    </div>
  );
}

function ManualSections({
  sections,
  blankAnswers,
  onBlankChange,
  graded,
}: {
  sections: ManualSection[];
  blankAnswers: Record<string, string>;
  onBlankChange: (id: string, value: string) => void;
  graded: boolean;
}): React.JSX.Element {
  return (
    <div className="space-y-10">
      {sections.map((section) => (
        <section key={section.heading}>
          <h3 className="heading-3 mb-4">{section.heading}</h3>
          <div className="space-y-4">
            <Paragraphs text={section.body} />
          </div>
          {(section.blanks ?? []).length > 0 && (
            <div className="mt-6 grid gap-3">
              {(section.blanks ?? []).map((blank) => (
                <BlankField
                  key={blank.id}
                  blank={blank}
                  value={blankAnswers[blank.id] ?? ""}
                  onChange={(value) => onBlankChange(blank.id, value)}
                  graded={graded}
                />
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}

const DISC_TRAITS = ["D", "I", "S", "C"] as const;
type DiscTrait = (typeof DISC_TRAITS)[number];

function DiscAssessment({
  answers,
  onChange,
}: {
  answers: Record<string, number>;
  onChange: (id: string, value: number) => void;
}): React.JSX.Element {
  const questions = content.stepTwo.disc.questions;
  const totals = useMemo(() => {
    const sums: Record<DiscTrait, number> = { D: 0, I: 0, S: 0, C: 0 };
    for (const q of questions) {
      sums[q.trait] += answers[q.id] ?? 0;
    }
    return sums;
  }, [answers, questions]);
  const answered = questions.filter((q) => answers[q.id] !== undefined).length;
  const complete = answered === questions.length;
  const ranked = useMemo(
    () =>
      (Object.entries(totals) as [DiscTrait, number][]).sort(
        ([, a], [, b]) => b - a,
      ),
    [totals],
  );
  const primary = ranked[0];
  const secondary = ranked[1];
  const primaryProfile = primary
    ? content.stepTwo.disc.profiles[primary[0]]
    : undefined;
  const secondaryProfile = secondary
    ? content.stepTwo.disc.profiles[secondary[0]]
    : undefined;

  return (
    <section aria-labelledby="disc-heading" className="mt-12">
      <h3 id="disc-heading" className="heading-3 mb-2">
        Personality Assessment (DISC)
      </h3>
      <p className="mb-6 text-base leading-relaxed text-muted-foreground">
        {content.stepTwo.disc.instructions}
      </p>
      <div className="grid gap-6">
        {DISC_TRAITS.map((trait) => (
          <fieldset
            key={trait}
            className="rounded-xl border border-border bg-card p-5"
          >
            <legend className="px-2 text-sm font-semibold">
              Box {DISC_TRAITS.indexOf(trait) + 1} — {trait}
            </legend>
            <div className="grid gap-4">
              {questions
                .filter((q) => q.trait === trait)
                .map((q: DiscQuestion) => (
                  <div key={q.id}>
                    <p className="mb-2 text-sm font-medium">{q.text}</p>
                    <div
                      role="radiogroup"
                      aria-label={q.text}
                      className="flex flex-wrap gap-2"
                    >
                      {DISC_SCALE.map((label, index) => {
                        const value = index + 1;
                        return (
                          <label
                            key={label}
                            className={cn(
                              "flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                              answers[q.id] === value
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-background hover:border-primary",
                            )}
                          >
                            <input
                              type="radio"
                              name={`disc-${q.id}`}
                              value={value}
                              checked={answers[q.id] === value}
                              onChange={() => onChange(q.id, value)}
                              className="sr-only"
                            />
                            {label}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              {trait} total:{" "}
              <strong className="text-foreground">{totals[trait]}</strong> / 25
            </p>
          </fieldset>
        ))}
      </div>
      {complete &&
        primary &&
        secondary &&
        primaryProfile &&
        secondaryProfile && (
          <div className="mt-6 rounded-xl bg-muted p-6">
            <h4 className="heading-4 mb-2">
              Your style: {primary[0]}
              {secondary[0]} — {primaryProfile.name} / {secondaryProfile.name}
            </h4>
            <p className="text-base leading-relaxed text-muted-foreground">
              {primaryProfile.description}
            </p>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              {secondaryProfile.description}
            </p>
            <div className="mt-6 grid gap-2">
              {ranked.map(([trait, total]) => (
                <div key={trait} className="flex items-center gap-3 text-sm">
                  <span className="w-6 font-semibold">{trait}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-background">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${(total / 25) * 100}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-muted-foreground">
                    {total}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      {!complete && (
        <p className="mt-4 text-sm text-muted-foreground">
          Answered {answered} of {questions.length} — answer them all to see
          your result.
        </p>
      )}
    </section>
  );
}

function GiftAssessment({
  answers,
  onChange,
}: {
  answers: Record<string, number>;
  onChange: (id: string, value: number) => void;
}): React.JSX.Element {
  const { questions, gifts } = content.stepTwo.spiritualGifts;
  const totals = useMemo(() => {
    const sums = new Map<string, number>();
    for (const q of questions) {
      sums.set(q.gift, (sums.get(q.gift) ?? 0) + (answers[q.id] ?? 0));
    }
    return gifts
      .map((gift) => ({ gift, total: sums.get(gift.name) ?? 0 }))
      .sort((a, b) => b.total - a.total);
  }, [answers, gifts, questions]);
  const answered = questions.filter((q) => answers[q.id] !== undefined).length;
  const complete = answered === questions.length;
  const topThree = totals.slice(0, 3);

  return (
    <section aria-labelledby="gifts-heading" className="mt-12">
      <h3 id="gifts-heading" className="heading-3 mb-2">
        Spiritual Gifts Assessment
      </h3>
      <p className="mb-6 text-base leading-relaxed text-muted-foreground">
        {content.stepTwo.spiritualGifts.instructions}
      </p>
      <div className="grid gap-3">
        {questions.map((q: GiftQuestion, index) => (
          <div
            key={q.id}
            className="rounded-lg border border-border bg-card p-4"
          >
            <p className="mb-2 text-sm font-medium">
              {index + 1}. {q.text}
            </p>
            <div
              role="radiogroup"
              aria-label={q.text}
              className="flex flex-wrap gap-2"
            >
              {GIFT_SCALE.map((label, scaleIndex) => {
                const value = scaleIndex + 1;
                return (
                  <label
                    key={label}
                    className={cn(
                      "flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                      answers[q.id] === value
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background hover:border-primary",
                    )}
                  >
                    <input
                      type="radio"
                      name={`gift-${q.id}`}
                      value={value}
                      checked={answers[q.id] === value}
                      onChange={() => onChange(q.id, value)}
                      className="sr-only"
                    />
                    {label}
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {complete && (
        <div className="mt-6 rounded-xl bg-muted p-6">
          <h4 className="heading-4 mb-4">Your top spiritual gifts</h4>
          <div className="grid gap-4">
            {topThree.map(({ gift, total }) => (
              <div key={gift.name}>
                <p className="font-semibold">
                  {gift.name} — {total} / 9
                </p>
                <p className="text-base leading-relaxed text-muted-foreground">
                  {gift.description}
                </p>
              </div>
            ))}
          </div>
          <details className="mt-6">
            <summary className="cursor-pointer text-sm font-medium text-primary">
              See all 24 gift totals
            </summary>
            <ul className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
              {totals.map(({ gift, total }) => (
                <li key={gift.name} className="flex justify-between gap-2">
                  <span>{gift.name}</span>
                  <span className="text-muted-foreground">{total} / 9</span>
                </li>
              ))}
            </ul>
          </details>
        </div>
      )}
      {!complete && (
        <p className="mt-4 text-sm text-muted-foreground">
          Answered {answered} of {questions.length} — answer them all to see
          your top gifts.
        </p>
      )}
    </section>
  );
}

function PurposeStatement({
  serve,
  by,
  onServeChange,
  onByChange,
}: {
  serve: string;
  by: string;
  onServeChange: (value: string) => void;
  onByChange: (value: string) => void;
}): React.JSX.Element {
  return (
    <section aria-labelledby="purpose-heading" className="mt-12">
      <h3 id="purpose-heading" className="heading-3 mb-2">
        My Purpose
      </h3>
      <p className="mb-4 text-base leading-relaxed text-muted-foreground">
        {content.stepTwo.spiritualGifts.purposeStatement}
      </p>
      <p className="flex flex-wrap items-center gap-2 text-base leading-8">
        <span>My purpose is to</span>
        <Input
          value={serve}
          onChange={(event) => onServeChange(event.target.value)}
          placeholder="Serve God"
          aria-label="My purpose is to"
          className="w-48 max-w-full"
        />
        <span>by</span>
        <Input
          value={by}
          onChange={(event) => onByChange(event.target.value)}
          placeholder="Serving Others"
          aria-label="by"
          className="w-48 max-w-full"
        />
        <span>.</span>
      </p>
    </section>
  );
}

function LeaderDeclaration({
  affirmed,
  name,
  date,
  onAffirmChange,
  onNameChange,
  onDateChange,
}: {
  affirmed: boolean;
  name: string;
  date: string;
  onAffirmChange: (value: boolean) => void;
  onNameChange: (value: string) => void;
  onDateChange: (value: string) => void;
}): React.JSX.Element {
  return (
    <section aria-labelledby="declaration-heading" className="mt-12">
      <h3 id="declaration-heading" className="heading-3 mb-2">
        Leader Declaration
      </h3>
      <blockquote className="rounded-xl border-l-4 border-primary bg-muted p-6 text-base leading-relaxed">
        {content.stepThree.leaderDeclaration}
      </blockquote>
      <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-card p-4">
        <input
          type="checkbox"
          checked={affirmed}
          onChange={(event) => onAffirmChange(event.target.checked)}
          className="mt-1 size-5 accent-primary"
        />
        <span className="text-sm leading-6">
          I affirm this declaration — my answer in advance is yes.
        </span>
      </label>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="declaration-name"
            className="mb-1 block text-sm font-medium"
          >
            Sign your full name
          </label>
          <Input
            id="declaration-name"
            value={name}
            onChange={(event) => onNameChange(event.target.value)}
            placeholder="Type your full name as your signature"
          />
        </div>
        <div>
          <label
            htmlFor="declaration-date"
            className="mb-1 block text-sm font-medium"
          >
            Date
          </label>
          <Input
            id="declaration-date"
            type="date"
            value={date}
            onChange={(event) => onDateChange(event.target.value)}
          />
        </div>
      </div>
    </section>
  );
}

function DreamTeams({
  selected,
  onToggle,
}: {
  selected: string[];
  onToggle: (name: string) => void;
}): React.JSX.Element {
  return (
    <section aria-labelledby="teams-heading" className="mt-12">
      <h3 id="teams-heading" className="heading-3 mb-2">
        Dream Teams
      </h3>
      <p className="mb-6 text-base leading-relaxed text-muted-foreground">
        Which Dream Team(s) interest you? Choose any that fit your design —
        teams marked “not currently active” can start when gifted people join.
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        {content.stepFour.dreamTeams.map((team) => {
          const checked = selected.includes(team.name);
          return (
            <label
              key={team.name}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors",
                checked
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card hover:border-primary",
              )}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(team.name)}
                className="mt-1 size-5 shrink-0 accent-primary"
                aria-label={team.name}
              />
              <span>
                <span className="flex flex-wrap items-center gap-2 font-semibold">
                  {team.name}
                  {!team.active && (
                    <Badge variant="secondary">Not currently active</Badge>
                  )}
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                  {team.description}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </section>
  );
}

/**
 * Teaching video for a step, played with a native <video> element from the
 * Drive file's direct media URL. The Drive /preview iframe used to fail in
 * Chrome with a blank frame and "unable to play video" because the preview
 * player needs third-party cookies; a plain media fetch does not, so this
 * plays where the embed did not. Watching to the end (or past 90%) marks
 * the video watched automatically; visitors who watch in Google Drive
 * instead can tick the box by hand.
 */
function StepVideo({
  step,
  watched,
  onWatchedChange,
}: {
  step: StepNumber;
  watched: boolean;
  onWatchedChange: (value: boolean) => void;
}): React.JSX.Element {
  const video = STEP_VIDEOS[step];
  const [failed, setFailed] = useState(false);

  const handleTimeUpdate = (
    event: React.SyntheticEvent<HTMLVideoElement>,
  ): void => {
    const el = event.currentTarget;
    if (!watched && el.duration > 0 && el.currentTime / el.duration >= 0.9) {
      onWatchedChange(true);
    }
  };

  return (
    <div>
      <div className="overflow-hidden rounded-xl bg-black shadow-md">
        <div className="aspect-video w-full">
          {failed ? (
            <div className="flex size-full flex-col items-center justify-center gap-3 p-6 text-center">
              <p className="text-sm font-medium text-white">
                This video won&apos;t play here
              </p>
              <p className="text-sm text-white/70">
                Watch it in Google Drive instead — it plays there.
              </p>
              <Button asChild variant="secondary" size="sm">
                <Link
                  href={driveViewUrl(video.fileId)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Play className="size-4" aria-hidden /> Watch on Google Drive
                </Link>
              </Button>
            </div>
          ) : (
            <video
              controls
              playsInline
              preload="metadata"
              src={driveDirectVideoUrl(video.fileId)}
              title={video.title}
              onEnded={() => onWatchedChange(true)}
              onTimeUpdate={handleTimeUpdate}
              onError={() => setFailed(true)}
              className="size-full object-contain"
            />
          )}
        </div>
      </div>
      <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-card p-4">
        <input
          type="checkbox"
          checked={watched}
          onChange={(event) => onWatchedChange(event.target.checked)}
          className="mt-1 size-5 shrink-0 accent-primary"
        />
        {watched ? (
          <span className="flex items-center gap-1 text-sm font-medium leading-6 text-green-700">
            <Check className="size-4" aria-hidden /> I&apos;ve watched this
            video
          </span>
        ) : (
          <span className="text-sm leading-6">
            I&apos;ve watched this video — tick the box when you&apos;re done,
            or watch it in Google Drive below.
          </span>
        )}
      </label>
      <p className="mt-3 text-sm text-muted-foreground">
        <Link
          href={driveViewUrl(video.fileId)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
        >
          Open video in Google Drive{" "}
          <ExternalLink className="size-3.5" aria-hidden />
        </Link>
      </p>
    </div>
  );
}

function StepPager({
  step,
  onNavigate,
}: {
  step: StepNumber;
  onNavigate: (view: View) => void;
}): React.JSX.Element {
  return (
    <nav
      aria-label="Step navigation"
      className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6"
    >
      {step > 1 ? (
        <Button
          variant="outline"
          onClick={() => onNavigate(`step${step - 1}` as View)}
        >
          <ArrowLeft className="size-4" aria-hidden /> Previous step
        </Button>
      ) : (
        <Button variant="outline" onClick={() => onNavigate("home")}>
          <ArrowLeft className="size-4" aria-hidden /> All steps
        </Button>
      )}
      {step < 4 ? (
        <Button onClick={() => onNavigate(`step${step + 1}` as View)}>
          Next step <ArrowRight className="size-4" aria-hidden />
        </Button>
      ) : (
        <Button onClick={() => onNavigate("next")}>
          Next Steps <ArrowRight className="size-4" aria-hidden />
        </Button>
      )}
    </nav>
  );
}

function CheckAnswers({
  blanks,
  blankAnswers,
  graded,
  onCheck,
}: {
  blanks: Blank[];
  blankAnswers: Record<string, string>;
  graded: boolean;
  onCheck: () => void;
}): React.JSX.Element {
  const answered = blanks.filter(
    (b) => (blankAnswers[b.id] ?? "").trim() !== "",
  ).length;
  const correct = graded
    ? blanks.filter((b) => isCorrect(b, blankAnswers[b.id] ?? "")).length
    : null;
  return (
    <div className="mt-10 rounded-xl bg-muted p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="font-semibold">Check my answers</h4>
          <p className="text-sm text-muted-foreground">
            Answered {answered} of {blanks.length} blanks
            {correct !== null && ` — ${correct} of ${blanks.length} correct`}
          </p>
        </div>
        <Button onClick={onCheck}>Check my answers</Button>
      </div>
      {correct !== null && correct < blanks.length && (
        <p className="mt-3 text-sm text-muted-foreground">
          Review the answers marked above — the correct answer is shown for any
          you missed. Fix them and check again.
        </p>
      )}
      {correct !== null && correct === blanks.length && blanks.length > 0 && (
        <p className="mt-3 flex items-center gap-1 text-sm font-medium text-green-700">
          <Check className="size-4" aria-hidden /> All correct — well done!
        </p>
      )}
    </div>
  );
}

function StepView({
  step,
  blankAnswers,
  onBlankChange,
  graded,
  onCheck,
  videoWatched,
  onVideoWatchedChange,
  manualComplete,
  discAnswers,
  onDiscChange,
  giftAnswers,
  onGiftChange,
  purposeServe,
  purposeBy,
  onPurposeServeChange,
  onPurposeByChange,
  declarationAffirmed,
  declarationName,
  declarationDate,
  onDeclarationAffirmChange,
  onDeclarationNameChange,
  onDeclarationDateChange,
  selectedTeams,
  onToggleTeam,
  onNavigate,
}: {
  step: StepNumber;
  blankAnswers: Record<string, string>;
  onBlankChange: (id: string, value: string) => void;
  graded: boolean;
  onCheck: () => void;
  videoWatched: boolean;
  onVideoWatchedChange: (value: boolean) => void;
  manualComplete: boolean;
  discAnswers: Record<string, number>;
  onDiscChange: (id: string, value: number) => void;
  giftAnswers: Record<string, number>;
  onGiftChange: (id: string, value: number) => void;
  purposeServe: string;
  purposeBy: string;
  onPurposeServeChange: (value: string) => void;
  onPurposeByChange: (value: string) => void;
  declarationAffirmed: boolean;
  declarationName: string;
  declarationDate: string;
  onDeclarationAffirmChange: (value: boolean) => void;
  onDeclarationNameChange: (value: string) => void;
  onDeclarationDateChange: (value: string) => void;
  selectedTeams: string[];
  onToggleTeam: (name: string) => void;
  onNavigate: (view: View) => void;
}): React.JSX.Element {
  const stepData = getStep(step);
  const stepMeta = STEPS.find((s) => s.number === step) ?? STEPS[0];
  const blanks = getStepBlanks(step);

  return (
    <div className="grid h-screen grid-rows-[auto_minmax(0,1fr)] supports-[height:100dvh]:h-dvh lg:block lg:h-auto">
      <div className="container-spacing container mx-auto max-w-7xl pt-6 lg:pt-10">
        <Button variant="ghost" size="sm" onClick={() => onNavigate("home")}>
          <ArrowLeft className="size-4" aria-hidden /> All steps
        </Button>
        <div className="mt-4">
          <Badge variant="secondary">
            {stepMeta?.tag} — Step {step} of 4
          </Badge>
          <h1 className="heading-1 mt-3">{stepData.title}</h1>
          <p className="mt-3 max-w-3xl text-lg text-muted-foreground">
            {stepData.intro}
          </p>
          <p className="mt-3 text-sm font-medium">
            {videoWatched ? (
              <span className="inline-flex items-center gap-1 text-green-700">
                <Check className="size-4" aria-hidden /> Video watched
              </span>
            ) : (
              <span className="text-muted-foreground">
                Video not watched yet
              </span>
            )}
            <span className="mx-2 text-muted-foreground">·</span>
            {manualComplete ? (
              <span className="inline-flex items-center gap-1 text-green-700">
                <Check className="size-4" aria-hidden /> Manual complete
              </span>
            ) : (
              <span className="text-muted-foreground">Manual in progress</span>
            )}
          </p>
        </div>
      </div>

      <div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)] lg:mx-auto lg:mt-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-none lg:gap-10 lg:px-6 lg:pb-16 lg:max-w-7xl">
        <div className="container-spacing px-4 pt-6 lg:sticky lg:top-24 lg:self-start lg:px-0 lg:pt-0">
          <StepVideo
            step={step}
            watched={videoWatched}
            onWatchedChange={onVideoWatchedChange}
          />
        </div>

        <div className="container-spacing min-h-0 overflow-y-auto px-4 pb-10 pt-6 lg:overflow-visible lg:px-0 lg:pb-0 lg:pt-0">
          <ManualSections
            sections={stepData.sections}
            blankAnswers={blankAnswers}
            onBlankChange={onBlankChange}
            graded={graded}
          />
          {step === 2 && (
            <>
              <DiscAssessment answers={discAnswers} onChange={onDiscChange} />
              <GiftAssessment answers={giftAnswers} onChange={onGiftChange} />
              <PurposeStatement
                serve={purposeServe}
                by={purposeBy}
                onServeChange={onPurposeServeChange}
                onByChange={onPurposeByChange}
              />
            </>
          )}
          {step === 3 && (
            <LeaderDeclaration
              affirmed={declarationAffirmed}
              name={declarationName}
              date={declarationDate}
              onAffirmChange={onDeclarationAffirmChange}
              onNameChange={onDeclarationNameChange}
              onDateChange={onDeclarationDateChange}
            />
          )}
          {step === 4 && (
            <DreamTeams selected={selectedTeams} onToggle={onToggleTeam} />
          )}
          <CheckAnswers
            blanks={blanks}
            blankAnswers={blankAnswers}
            graded={graded}
            onCheck={onCheck}
          />
          <StepPager step={step} onNavigate={onNavigate} />
        </div>
      </div>
    </div>
  );
}

/** Shown when a visitor has finished all 8 points — 4 videos + 4 manual
 * sections — inviting them to tell the church office via the completion form. */
function CompletionBanner(): React.JSX.Element {
  return (
    <div className="rounded-3xl bg-primary px-4 py-12 text-center text-primary-foreground shadow-sm md:px-8">
      <h2 className="heading-2 text-primary-foreground">
        You finished Discover Track!
      </h2>
      <p className="mx-auto mt-3 max-w-2xl text-lg text-primary-foreground/90">
        You watched all four teaching videos and completed all four manual
        sections. Let the church office know so we can celebrate with you and
        help you take your next step.
      </p>
      <Button asChild variant="secondary" size="lg" className="mt-8">
        <Link href={COMPLETION_FORM_URL} target="_blank" rel="noreferrer">
          Tell the church office you finished
          <ExternalLink className="size-4" aria-hidden />
        </Link>
      </Button>
    </div>
  );
}

function SubmitForms(): React.JSX.Element {
  return (
    <section aria-labelledby="submit-heading" className="section-spacing-tight">
      <div className="container mx-auto px-4 md:px-6">
        <div className="rounded-3xl bg-muted px-4 py-12 md:px-8">
          <h2 id="submit-heading" className="heading-2 text-center">
            Submit your answers
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-lg text-muted-foreground">
            When you finish a step, send your answers to the church office with
            the form for that step. Each form opens in a new tab.
          </p>
          <div className="mx-auto mt-8 grid max-w-4xl gap-3 sm:grid-cols-2">
            {STEPS.map((step) => (
              <Button key={step.number} asChild variant="outline" size="lg">
                <Link
                  href={FORM_LINKS[step.number]}
                  target="_blank"
                  rel="noreferrer"
                >
                  {step.tag} — Submit {step.name}
                  <ExternalLink className="size-4" aria-hidden />
                </Link>
              </Button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function NextStepsView({
  onNavigate,
  allComplete,
}: {
  onNavigate: (view: View) => void;
  allComplete: boolean;
}): React.JSX.Element {
  return (
    <div className="section-spacing">
      <div className="container mx-auto max-w-4xl px-4 md:px-6">
        <Button variant="ghost" size="sm" onClick={() => onNavigate("home")}>
          <ArrowLeft className="size-4" aria-hidden /> All steps
        </Button>
        <Badge variant="secondary" className="mt-4">
          Next Steps
        </Badge>
        <h1 className="heading-1 mt-3">What&apos;s next?</h1>
        <p className="mt-3 text-lg text-muted-foreground">
          You&apos;ve walked through all four steps of Discover Track.
          Here&apos;s how to take the next step:
        </p>
        {allComplete && (
          <div className="mt-8">
            <CompletionBanner />
          </div>
        )}
        <ol className="mt-8 grid gap-4">
          <li className="rounded-xl border border-border bg-card p-6">
            <p className="flex items-center gap-3 font-semibold">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                1
              </span>
              Contact the church office for the needed forms
            </p>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              Reach out to the church office and they&apos;ll get you the forms
              to fill out.
            </p>
            <p className="mt-4 flex flex-wrap gap-4 text-sm">
              <Link
                href={`mailto:${CHURCH_OFFICE.email}`}
                className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
              >
                <Mail className="size-4" aria-hidden /> {CHURCH_OFFICE.email}
              </Link>
              <Link
                href={CHURCH_OFFICE.phoneHref}
                className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
              >
                <Phone className="size-4" aria-hidden /> {CHURCH_OFFICE.phone}
              </Link>
            </p>
          </li>
          <li className="rounded-xl border border-border bg-card p-6">
            <p className="flex items-center gap-3 font-semibold">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                2
              </span>
              Schedule a 30-minute appointment with a pastor
            </p>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              Sit down with one of our pastors for 30 minutes to talk through
              your next steps. Contact the church office to find a time.
            </p>
            <p className="mt-4 flex flex-wrap gap-4 text-sm">
              <Link
                href={`mailto:${CHURCH_OFFICE.email}`}
                className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
              >
                <Mail className="size-4" aria-hidden /> {CHURCH_OFFICE.email}
              </Link>
              <Link
                href={CHURCH_OFFICE.phoneHref}
                className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
              >
                <Phone className="size-4" aria-hidden /> {CHURCH_OFFICE.phone}
              </Link>
            </p>
          </li>
        </ol>
        <div className="mt-8 rounded-xl bg-muted p-6 text-sm leading-relaxed text-muted-foreground">
          <p className="font-semibold text-foreground">Church office</p>
          <p>
            {CHURCH_OFFICE.address} · {CHURCH_OFFICE.phone} ·{" "}
            <Link
              href={`mailto:${CHURCH_OFFICE.email}`}
              className="font-medium text-primary hover:underline"
            >
              {CHURCH_OFFICE.email}
            </Link>
          </p>
        </div>
        <div className="mt-8">
          <Button onClick={() => onNavigate("step4")}>
            <ArrowLeft className="size-4" aria-hidden /> Back to stepFOUR
          </Button>
        </div>
      </div>
    </div>
  );
}

export function DiscoverTrackClient(): React.JSX.Element {
  const [view, setView] = useState<View>("home");
  const [blankAnswers, setBlankAnswers] = useState<Record<string, string>>({});
  const [gradedSteps, setGradedSteps] = useState<Record<number, boolean>>({});
  const [discAnswers, setDiscAnswers] = useState<Record<string, number>>({});
  const [giftAnswers, setGiftAnswers] = useState<Record<string, number>>({});
  const [purposeServe, setPurposeServe] = useState("");
  const [purposeBy, setPurposeBy] = useState("");
  const [declarationAffirmed, setDeclarationAffirmed] = useState(false);
  const [declarationName, setDeclarationName] = useState("");
  const [declarationDate, setDeclarationDate] = useState("");
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [visitedNext, setVisitedNext] = useState(false);
  const [watchedVideos, setWatchedVideos] = useState<Record<number, boolean>>(
    {},
  );
  const [hydrated, setHydrated] = useState(false);
  const [copied, setCopied] = useState(false);

  // Restore saved progress once on mount (client-only: localStorage is not
  // available during server rendering). Reading it during render would
  // mismatch the server-rendered HTML, so the effect is intentional.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as SavedProgress;
        if (saved.blankAnswers) setBlankAnswers(saved.blankAnswers);
        if (saved.discAnswers) setDiscAnswers(saved.discAnswers);
        if (saved.giftAnswers) setGiftAnswers(saved.giftAnswers);
        if (saved.purposeServe !== undefined)
          setPurposeServe(saved.purposeServe);
        if (saved.purposeBy !== undefined) setPurposeBy(saved.purposeBy);
        if (saved.declarationAffirmed !== undefined)
          setDeclarationAffirmed(saved.declarationAffirmed);
        if (saved.declarationName !== undefined)
          setDeclarationName(saved.declarationName);
        if (saved.declarationDate !== undefined)
          setDeclarationDate(saved.declarationDate);
        if (saved.selectedTeams) setSelectedTeams(saved.selectedTeams);
        if (saved.watchedVideos) setWatchedVideos(saved.watchedVideos);
        if (saved.visitedNext !== undefined) setVisitedNext(saved.visitedNext);
      }
    } catch {
      // Corrupt or unavailable saved progress — start fresh.
    }
    setHydrated(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Save progress on every change (only after the saved copy has loaded, so
  // the first render never wipes it).
  useEffect(() => {
    if (!hydrated) return;
    try {
      const saved: SavedProgress = {
        blankAnswers,
        discAnswers,
        giftAnswers,
        purposeServe,
        purposeBy,
        declarationAffirmed,
        declarationName,
        declarationDate,
        selectedTeams,
        watchedVideos,
        visitedNext,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // Storage full or unavailable — progress just lasts for this visit.
    }
  }, [
    hydrated,
    blankAnswers,
    discAnswers,
    giftAnswers,
    purposeServe,
    purposeBy,
    declarationAffirmed,
    declarationName,
    declarationDate,
    selectedTeams,
    watchedVideos,
    visitedNext,
  ]);

  const navigate = (next: View): void => {
    if (next === "next") setVisitedNext(true);
    setView(next);
    window.scrollTo({ top: 0 });
  };

  const stepComplete = (n: StepNumber): boolean => {
    const blanks = getStepBlanks(n);
    const blanksDone = blanks.every(
      (b) => (blankAnswers[b.id] ?? "").trim() !== "",
    );
    if (n === 2) {
      const discDone = content.stepTwo.disc.questions.every(
        (q) => discAnswers[q.id] !== undefined,
      );
      const giftsDone = content.stepTwo.spiritualGifts.questions.every(
        (q) => giftAnswers[q.id] !== undefined,
      );
      return blanksDone && discDone && giftsDone;
    }
    if (n === 3) {
      return blanksDone && declarationAffirmed && declarationName.trim() !== "";
    }
    if (n === 4) {
      return blanksDone && selectedTeams.length > 0;
    }
    return blanksDone;
  };

  const videoComplete = (n: StepNumber): boolean => watchedVideos[n] === true;

  const completedCount = (STEPS.map((s) => s.number) as StepNumber[]).reduce(
    (total, n) =>
      total + (stepComplete(n) ? 1 : 0) + (videoComplete(n) ? 1 : 0),
    0,
  );
  const allComplete = completedCount === 8;
  const progress = Math.round((completedCount / 8) * 100);

  const discTotals = useMemo(() => {
    const sums: Record<DiscTrait, number> = { D: 0, I: 0, S: 0, C: 0 };
    for (const q of content.stepTwo.disc.questions) {
      sums[q.trait] += discAnswers[q.id] ?? 0;
    }
    return sums;
  }, [discAnswers]);

  const giftTotals = useMemo(() => {
    const sums = new Map<string, number>();
    for (const q of content.stepTwo.spiritualGifts.questions) {
      sums.set(q.gift, (sums.get(q.gift) ?? 0) + (giftAnswers[q.id] ?? 0));
    }
    return content.stepTwo.spiritualGifts.gifts
      .map((gift) => ({ name: gift.name, total: sums.get(gift.name) ?? 0 }))
      .sort((a, b) => b.total - a.total);
  }, [giftAnswers]);

  const buildSummary = (): string => {
    const lines: string[] = [];
    lines.push("DISCOVER TRACK — MY ANSWERS");
    lines.push("Spirit of Life Church");
    lines.push("");
    for (const n of [1, 2, 3, 4] as StepNumber[]) {
      const stepData = getStep(n);
      lines.push(`${STEPS[n - 1]?.tag} — ${stepData.title}`);
      lines.push(
        `  Teaching video: ${videoComplete(n) ? "watched" : "not watched yet"}`,
      );
      for (const blank of getStepBlanks(n)) {
        const value = blankAnswers[blank.id] ?? "";
        lines.push(
          `  ${blank.before}${value || "[not answered]"}${blank.after}`,
        );
      }
      if (n === 2) {
        const ranked = (
          Object.entries(discTotals) as [DiscTrait, number][]
        ).sort(([, a], [, b]) => b - a);
        lines.push(
          `  DISC result: ${ranked.map(([t, total]) => `${t} ${total}`).join(", ")}`,
        );
        lines.push(
          `  Top spiritual gifts: ${giftTotals
            .slice(0, 3)
            .map((g) => `${g.name} (${g.total}/9)`)
            .join(", ")}`,
        );
        lines.push(
          `  My purpose is to ${purposeServe || "[not filled in]"} by ${purposeBy || "[not filled in]"}.`,
        );
      }
      if (n === 3) {
        lines.push(
          `  Leader Declaration: ${declarationAffirmed ? "affirmed" : "not affirmed"}${declarationName ? ` — signed ${declarationName}` : ""}${declarationDate ? ` on ${declarationDate}` : ""}`,
        );
      }
      if (n === 4) {
        lines.push(
          `  Dream Teams I'm interested in: ${selectedTeams.length > 0 ? selectedTeams.join(", ") : "[none selected]"}`,
        );
      }
      lines.push("");
    }
    lines.push("NEXT STEPS");
    lines.push(
      "1. Contact the church office for the needed forms to fill out.",
    );
    lines.push("2. Schedule a 30-minute appointment with a pastor.");
    lines.push(
      `Church office: ${CHURCH_OFFICE.email} · ${CHURCH_OFFICE.phone}`,
    );
    return lines.join("\n");
  };

  const copySummary = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(buildSummary());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const downloadSummary = (): void => {
    const blob = new Blob([buildSummary()], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "discover-track-answers.txt";
    link.click();
    URL.revokeObjectURL(url);
  };

  const toggleTeam = (name: string): void => {
    setSelectedTeams((current) =>
      current.includes(name)
        ? current.filter((team) => team !== name)
        : [...current, name],
    );
  };

  if (view === "next") {
    return <NextStepsView onNavigate={navigate} allComplete={allComplete} />;
  }

  if (view !== "home") {
    const step = Number(view.replace("step", "")) as StepNumber;
    return (
      <StepView
        step={step}
        blankAnswers={blankAnswers}
        onBlankChange={(id, value) =>
          setBlankAnswers((current) => ({ ...current, [id]: value }))
        }
        graded={gradedSteps[step] ?? false}
        onCheck={() =>
          setGradedSteps((current) => ({ ...current, [step]: true }))
        }
        videoWatched={videoComplete(step)}
        onVideoWatchedChange={(value) =>
          setWatchedVideos((current) => ({ ...current, [step]: value }))
        }
        manualComplete={stepComplete(step)}
        discAnswers={discAnswers}
        onDiscChange={(id, value) =>
          setDiscAnswers((current) => ({ ...current, [id]: value }))
        }
        giftAnswers={giftAnswers}
        onGiftChange={(id, value) =>
          setGiftAnswers((current) => ({ ...current, [id]: value }))
        }
        purposeServe={purposeServe}
        purposeBy={purposeBy}
        onPurposeServeChange={setPurposeServe}
        onPurposeByChange={setPurposeBy}
        declarationAffirmed={declarationAffirmed}
        declarationName={declarationName}
        declarationDate={declarationDate}
        onDeclarationAffirmChange={setDeclarationAffirmed}
        onDeclarationNameChange={setDeclarationName}
        onDeclarationDateChange={setDeclarationDate}
        selectedTeams={selectedTeams}
        onToggleTeam={toggleTeam}
        onNavigate={navigate}
      />
    );
  }

  return (
    <div>
      <section className="section-spacing">
        <div className="container mx-auto max-w-5xl px-4 text-center md:px-6">
          <Badge variant="secondary">Spirit of Life Church</Badge>
          <h1 className="heading-1 mt-4">Discover Track</h1>
          <p className="mx-auto mt-4 max-w-3xl text-lg leading-relaxed text-muted-foreground">
            Discover Track guides you to discover your redemptive purpose and
            live the life God created for you. Made up of four steps — Discover
            Your Church, Discover Your Design, Discover Your Leadership, and
            Discover Your Team — these steps help you Encounter God, Grow in
            your walk, and Release your God-given gifts.
          </p>
          <div className="mx-auto mt-8 max-w-xl">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">Your progress</span>
              <span className="text-muted-foreground">
                {completedCount} of 8 complete
              </span>
            </div>
            <div
              className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Discover Track progress"
            >
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Four teaching videos and four manual sections — your progress is
              saved on this device.
            </p>
          </div>
        </div>
      </section>

      <section
        aria-label="Discover Track steps"
        className="section-spacing-tight"
      >
        <div className="container mx-auto max-w-6xl px-4 md:px-6">
          <div className="grid gap-4 md:grid-cols-2">
            {STEPS.map((step) => {
              const stepData = getStep(step.number);
              const videoDone = videoComplete(step.number);
              const manualDone = stepComplete(step.number);
              const done = videoDone && manualDone;
              return (
                <article
                  key={step.number}
                  className="rounded-xl border border-border bg-card p-6 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="secondary">{step.tag}</Badge>
                    {done && (
                      <Badge className="bg-green-700 text-white hover:bg-green-700">
                        <Check className="mr-1 size-3.5" aria-hidden /> Complete
                      </Badge>
                    )}
                  </div>
                  <h2 className="heading-3 mt-4">{stepData.title}</h2>
                  <p className="mt-2 leading-relaxed text-muted-foreground">
                    {stepData.intro}
                  </p>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Video: {videoDone ? "watched" : "not watched yet"} · Manual:{" "}
                    {manualDone ? "complete" : "in progress"}
                  </p>
                  <Button
                    className="mt-5"
                    onClick={() => navigate(`step${step.number}` as View)}
                  >
                    Start {step.tag}{" "}
                    <ArrowRight className="size-4" aria-hidden />
                  </Button>
                </article>
              );
            })}
            <article className="rounded-xl border border-primary bg-primary p-6 text-primary-foreground shadow-sm">
              <Badge className="bg-white/15 text-white hover:bg-white/15">
                Next Steps
              </Badge>
              <h2 className="heading-3 mt-4 text-primary-foreground">
                What&apos;s next?
              </h2>
              <p className="mt-2 leading-relaxed text-primary-foreground/90">
                After step four: contact the church office for the needed forms,
                then schedule a 30-minute appointment with a pastor.
              </p>
              <Button
                variant="secondary"
                className="mt-5"
                onClick={() => navigate("next")}
              >
                See Next Steps <ArrowRight className="size-4" aria-hidden />
              </Button>
              {visitedNext && (
                <p className="mt-3 flex items-center gap-1 text-sm font-medium">
                  <Check className="size-4" aria-hidden /> Viewed
                </p>
              )}
            </article>
          </div>
        </div>
      </section>

      {allComplete && (
        <section
          aria-label="Discover Track complete"
          className="section-spacing-tight"
        >
          <div className="container mx-auto max-w-4xl px-4 md:px-6">
            <CompletionBanner />
          </div>
        </section>
      )}

      <section
        aria-labelledby="summary-heading"
        className="section-spacing-tight"
      >
        <div className="container mx-auto max-w-4xl px-4 md:px-6">
          <div className="rounded-3xl bg-muted px-4 py-12 md:px-8">
            <h2 id="summary-heading" className="heading-2 text-center">
              Your answers summary
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-center text-lg text-muted-foreground">
              Copy or download a summary of everything you&apos;ve filled in,
              and send it to the church office — or submit each step with its
              form below.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button onClick={() => void copySummary()}>
                <Copy className="size-4" aria-hidden />
                {copied ? "Copied!" : "Copy my summary"}
              </Button>
              <Button variant="outline" onClick={downloadSummary}>
                <Download className="size-4" aria-hidden /> Download my summary
              </Button>
            </div>
          </div>
        </div>
      </section>

      <SubmitForms />
    </div>
  );
}
