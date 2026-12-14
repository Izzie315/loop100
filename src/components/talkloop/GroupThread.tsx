import { mediaFormat } from "@/lib/media-format";
import { indexReactions } from "@/lib/reaction-index";
import { useNoteScroll } from "@/hooks/useNoteScroll";
import { notifyParty } from "@/lib/alerts";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  SendHorizonal as DeliverIcon,
  ImagePlus,
  Camera,
  Clapperboard,
  Mic,
  Square,
  X,
  Pencil,
  Trash2,
  EyeOff,
  ArrowLeft,
  CheckCircle2 as PickedIcon,
  Circle as PickIcon,
} from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { durationLabel, timeLabel } from "@/lib/talkloop";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { NoteMediaList, type MediaItem } from "@/components/talkloop/NoteMedia";

export type LoopNote = {
  id: string;
  group_id: string;
  author_id: string;
  body: string;
  created_at: string;
  edited_at?: string | null;
  hidden_for?: string[] | null;
  media_url?: string | null;
  media_kind?: string | null;
  media_seconds?: number | null;
  media?: MediaItem[] | null;
};

type Pending = {
  file: File;
  kind: "photo" | "video" | "voice";
  previewUrl: string;
  seconds?: number;
};

type Reaction = { note_id: string; account_id: string; reaction: string };

export const REACTIONS: { key: string; glyph: string; label: string }[] = [
  { key: "haha", glyph: "🤣", label: "Ha ha" },
  { key: "thumbs_up", glyph: "👍", label: "Thumbs up" },
  { key: "thumbs_down", glyph: "👎", label: "Thumbs down" },
  { key: "heart", glyph: "❤️", label: "Heart" },
  { key: "smiley", glyph: "😊", label: "Smiley face" },
  { key: "sad", glyph: "😞", label: "Sad face" },
  { key: "laughing", glyph: "😂", label: "Laughing face" },
  { key: "crying", glyph: "😭", label: "Crying face" },
  { key: "question", glyph: "❓", label: "Question marks" },
  { key: "exclamation", glyph: "❗", label: "Exclamation points" },
  { key: "mad", glyph: "😠", label: "Mad face" },
];

const COLUMNS =
  "id, group_id, author_id, body, created_at, edited_at, hidden_for, media_url, media_kind, media_seconds, media";

export function GroupThread({
  loopId,
  loopName,
  names,
  onBack,
}: {
  loopId: string;
  loopName: string;
  names: Record<string, string>;
  onBack: () => void;
}) {
  const { account } = useAuth();
  const meId = account?.id;
  const [notes, setNotes] = useState<LoopNote[]>([]);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Pending[]>([]);
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [selected, setSelected] = useState<LoopNote | null>(null);
  const [editing, setEditing] = useState<LoopNote | null>(null);
  const [editDraft, setEditDraft] = useState("");

  const [uploadProgress, setUploadProgress] = useState(0);
  const pickRef = useRef<HTMLInputElement | null>(null);
  const captureRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pressRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    void supabase
      .from("group_notes")
      .select(COLUMNS)
      .eq("group_id", loopId)
      .order("created_at", { ascending: true })
      .then(({ data }) => {
        if (cancelled) return;
        const rows = (data as LoopNote[]) ?? [];
        setNotes(rows);
        const ids = rows.map((n) => n.id);
        if (ids.length === 0) {
          setReactions([]);
          return;
        }
        void supabase
          .from("group_note_reactions")
          .select("note_id, account_id, reaction")
          .in("note_id", ids)
          .then(({ data: r }) => {
            if (!cancelled) setReactions((r as Reaction[]) ?? []);
          });
      });
    return () => {
      cancelled = true;
    };
  }, [loopId]);

  useEffect(() => {
    const channel = supabase
      .channel(`tl-loop-${loopId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "group_notes",
          filter: `group_id=eq.${loopId}`,
        },
        (payload) => {
          const row = payload.new as LoopNote;
          setNotes((prev) => (prev.some((n) => n.id === row.id) ? prev : [...prev, row]));
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "group_notes",
          filter: `group_id=eq.${loopId}`,
        },
        (payload) => {
          const row = payload.new as LoopNote;
          setNotes((prev) => prev.map((n) => (n.id === row.id ? { ...n, ...row } : n)));
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "group_notes" },
        (payload) => {
          const gone = payload.old as { id?: string };
          if (!gone?.id) return;
          setNotes((prev) => prev.filter((n) => n.id !== gone.id));
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "group_note_reactions" },
        (payload) => {
          const row = payload.new as Reaction;
          setReactions((prev) =>
            prev.some((r) => r.note_id === row.note_id && r.account_id === row.account_id)
              ? prev
              : [...prev, row],
          );
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "group_note_reactions" },
        (payload) => {
          const row = payload.new as Reaction;
          setReactions((prev) =>
            prev.map((r) =>
              r.note_id === row.note_id && r.account_id === row.account_id ? row : r,
            ),
          );
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "group_note_reactions" },
        (payload) => {
          const gone = payload.old as { note_id?: string; account_id?: string };
          if (!gone?.note_id) return;
          setReactions((prev) =>
            prev.filter((r) => !(r.note_id === gone.note_id && r.account_id === gone.account_id)),
          );
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loopId]);

  useEffect(() => {
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
      recorderRef.current?.stream.getTracks().forEach((t) => t.stop());
      pending.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearPending = () => {
    pending.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    setPending([]);
  };

  const dropPending = (previewUrl: string) => {
    URL.revokeObjectURL(previewUrl);
    setPending((prev) => prev.filter((p) => p.previewUrl !== previewUrl));
  };

  const onPick = (file: File | undefined) => {
    if (!file) return;
    const isVideo = mediaFormat(file).kind === "video";
    const cap = isVideo ? 1000 * 1024 * 1024 : 20 * 1024 * 1024;
    if (file.size > cap) {
      toast.error(
        isVideo ? "That video is too large (1 GB max)." : "That photo is too large (20 MB max).",
      );
      return;
    }
    setPending((prev) => [
      ...prev,
      { file, kind: isVideo ? "video" : "photo", previewUrl: URL.createObjectURL(file) },
    ]);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      let elapsed = 0;
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (tickRef.current) clearInterval(tickRef.current);
        tickRef.current = null;
        const type = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunks, { type });
        if (blob.size < 1024) {
          toast.error("That recording was empty — try again.");
          return;
        }
        const ext = type.includes("mp4") ? "m4a" : "webm";
        const file = new File([blob], `voice.${ext}`, { type });
        setPending((prev) => [
          ...prev,
          { file, kind: "voice", previewUrl: URL.createObjectURL(blob), seconds: elapsed },
        ]);
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecSeconds(0);
      tickRef.current = setInterval(() => {
        elapsed += 1;
        setRecSeconds(elapsed);
        if (elapsed >= 300) recorder.stop();
      }, 1000);
    } catch {
      toast.error("Microphone access is needed to record.");
    }
  };

  const stopRecording = () => {
    recorderRef.current?.stop();
    recorderRef.current = null;
    setRecording(false);
  };

  const deliver = async () => {
    const body = draft.trim();
    if ((!body && pending.length === 0) || !meId || busy || recording) return;
    setBusy(true);
    const attached = pending;
    setUploadProgress(0);

    let media: MediaItem[];
    try {
      const [{ prepareMedia, uploadMedia }, { uploadAttachments }] = await Promise.all([
        import("@/lib/media-upload"), import("@/lib/media-batch"),
      ]);
      media = await uploadAttachments(
        attached, meId, prepareMedia, uploadMedia,
        (paths) => supabase.storage.from("note-media").remove(paths),
        setUploadProgress,
      );
    } catch {
      toast.error("Attachments could not be delivered. Please try again; your draft is still here.");
      setBusy(false);
      return;
    }
    const mediaUrl = media[0]?.path ?? null;

    const { data, error } = await supabase
      .from("group_notes")
      .insert({
        group_id: loopId,
        author_id: meId,
        body,
        media_url: mediaUrl,
        media_kind: media[0]?.kind ?? null,
        media_seconds: media[0]?.seconds ?? null,
        media: media.length > 0 ? media : null,
      })
      .select(COLUMNS)
      .single();
    if (error) {
      if (media.length) await supabase.storage.from("note-media").remove(media.map((item) => item.path));
      toast.error("That note could not be delivered. Your draft is still here.");
    }
    if (data) {
      setDraft("");
      if (draftRef.current) draftRef.current.style.height = "";
      clearPending();
      notifyParty("loop", (data as LoopNote).id, meId);
      setNotes((prev) =>
        prev.some((n) => n.id === (data as LoopNote).id) ? prev : [...prev, data as LoopNote],
      );
    }
    setBusy(false);
  };

  const reactionIndex = useMemo(() => indexReactions(reactions), [reactions]);
  const listed = useMemo(
    () => notes.filter((n) => !(n.hidden_for ?? []).includes(meId ?? "")),
    [notes, meId],
  );

  const { scrollRef, contentRef, onScroll } = useNoteScroll(loopId, listed.at(-1)?.id ?? null);

  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const draftRef = useRef<HTMLTextAreaElement | null>(null);
  const togglePick = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const stopPicking = () => {
    setPicking(false);
    setPicked(new Set());
  };
  const removePicked = async () => {
    const chosen = listed.filter((n) => picked.has(n.id));
    stopPicking();
    await Promise.all(chosen.map((n) => (n.author_id === meId ? unsend(n) : hideForMe(n))));
  };

  const beginPress = (note: LoopNote) => {
    if (picking) return;
    if (pressRef.current) clearTimeout(pressRef.current);
    pressRef.current = setTimeout(() => setSelected(note), 500);
  };
  const endPress = () => {
    if (pressRef.current) clearTimeout(pressRef.current);
    pressRef.current = null;
  };

  const unsend = async (note: LoopNote) => {
    setSelected(null);
    setNotes((prev) => prev.filter((n) => n.id !== note.id));
    const paths = (note.media ?? []).map((m) => m.path);
    if (note.media_url && !paths.includes(note.media_url)) paths.push(note.media_url);
    if (paths.length > 0) await supabase.storage.from("note-media").remove(paths);
    const { error } = await supabase.from("group_notes").delete().eq("id", note.id);
    if (error) toast.error("That note could not be pulled back.");
  };

  const hideForMe = async (note: LoopNote) => {
    setSelected(null);
    if (!meId) return;
    const next = Array.from(new Set([...(note.hidden_for ?? []), meId]));
    setNotes((prev) => prev.map((n) => (n.id === note.id ? { ...n, hidden_for: next } : n)));
    const { error } = await supabase
      .from("group_notes")
      .update({ hidden_for: next })
      .eq("id", note.id);
    if (error) toast.error("That note could not be removed from your view.");
  };

  const react = async (note: LoopNote, key: string) => {
    setSelected(null);
    if (!meId) return;
    setReactions((prev) => [
      ...prev.filter((r) => !(r.note_id === note.id && r.account_id === meId)),
      { note_id: note.id, account_id: meId, reaction: key },
    ]);
    const { error } = await supabase
      .from("group_note_reactions")
      .upsert({ note_id: note.id, account_id: meId, reaction: key });
    if (error) toast.error("That reaction could not be saved.");
  };

  const dropReaction = async (note: LoopNote) => {
    setSelected(null);
    if (!meId) return;
    setReactions((prev) => prev.filter((r) => !(r.note_id === note.id && r.account_id === meId)));
    const { error } = await supabase
      .from("group_note_reactions")
      .delete()
      .eq("note_id", note.id)
      .eq("account_id", meId);
    if (error) toast.error("That reaction could not be removed.");
  };

  const saveEdit = async () => {
    if (!editing) return;
    const body = editDraft.trim();
    if (!body && !editing.media_url && !(editing.media ?? []).length) return;
    const stamp = new Date().toISOString();
    setNotes((prev) =>
      prev.map((n) => (n.id === editing.id ? { ...n, body, edited_at: stamp } : n)),
    );
    setEditing(null);
    const { error } = await supabase
      .from("group_notes")
      .update({ body, edited_at: stamp })
      .eq("id", editing.id);
    if (error) toast.error("That change could not be saved.");
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      {listed.length > 0 && (
        <div className="flex items-center justify-end gap-2 px-1 pt-1">
          {picking ? (
            <>
              <span className="mr-auto text-xs text-muted-foreground">{picked.size} chosen</span>
              <Button type="button" size="sm" variant="ghost" onClick={stopPicking}>
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                disabled={picked.size === 0}
                onClick={() => void removePicked()}
              >
                Delete
              </Button>
            </>
          ) : (
            <Button type="button" size="sm" variant="ghost" onClick={() => setPicking(true)}>
              Select
            </Button>
          )}
        </div>
      )}
      <div className="flex items-center gap-2 pb-1">
        <Button size="icon" variant="ghost" className="h-9 w-9" onClick={onBack} aria-label="Back">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h2 className="truncate text-base font-semibold">{loopName}</h2>
      </div>

      <div ref={scrollRef} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-1 py-3">
        <div ref={contentRef} className="space-y-2">
        {listed.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No notes yet. Say something.
          </p>
        )}
        {listed.map((n) => {
          const mine = n.author_id === meId;
          const grouped = REACTIONS.map((r) => ({
            ...r,
            hits: reactionIndex.get(n.id)?.get(r.key) ?? [],
          })).filter((g) => g.hits.length > 0);
          const hasMedia = (n.media ?? []).length > 0 || Boolean(n.media_url && n.media_kind);
          return (
            <div
              key={n.id}
              className={cn("tl-note-row flex items-center gap-2", hasMedia && "tl-note-row-media", mine ? "justify-end" : "justify-start")}
              onClickCapture={(e) => {
                if (!picking) return;
                e.preventDefault();
                e.stopPropagation();
                togglePick(n.id);
              }}
            >
              {picking && (
                <span className="order-first shrink-0 text-primary" aria-hidden="true">
                  {picked.has(n.id) ? (
                    <PickedIcon className="h-6 w-6 fill-primary text-primary-foreground" />
                  ) : (
                    <PickIcon className="h-6 w-6 text-muted-foreground" />
                  )}
                </span>
              )}
              <div className="relative max-w-[78%]">
                <div
                  role="button"
                  tabIndex={0}
                  onPointerDown={() => beginPress(n)}
                  onPointerUp={endPress}
                  onPointerLeave={endPress}
                  onPointerCancel={endPress}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    if (picking) return;
                    setSelected(n);
                  }}
                  className={cn(
                    "cursor-pointer select-none space-y-2 rounded-2xl px-3.5 py-2 text-sm has-[.tl-att]:w-fit has-[.tl-att]:p-2",
                    mine
                      ? "bg-primary text-primary-foreground rounded-br-sm"
                      : "bg-secondary text-secondary-foreground rounded-bl-sm",
                  )}
                >
                  {!mine && (
                    <p className="text-[11px] font-medium text-primary">
                      {names[n.author_id] ?? "Someone"}
                    </p>
                  )}
                  {hasMedia && (
                    <div className="tl-att flex justify-center overflow-hidden rounded-xl">
                      <NoteMediaList
                        items={
                          (n.media ?? []).length > 0
                            ? (n.media ?? [])
                            : [{ path: n.media_url ?? "", kind: n.media_kind ?? "photo", seconds: n.media_seconds ?? null }]
                        }
                      />
                    </div>
                  )}
                  {n.body && (
                    <p className={cn("whitespace-pre-wrap break-words px-1", hasMedia && "max-w-[240px]")}>
                      {n.body}
                    </p>
                  )}
                  <p
                    className={cn(
                      "mt-1 text-[10px] font-mono opacity-60",
                      mine ? "text-primary-foreground" : "text-muted-foreground",
                    )}
                  >
                    {timeLabel(n.created_at)}
                    {n.edited_at ? " · edited" : ""}
                  </p>
                </div>
                {grouped.length > 0 && (
                  <div className="pointer-events-none absolute -top-3 flex flex-nowrap gap-0.5 ltr:right-2 rtl:left-2">
                    {grouped.map((g) => (
                      <span
                        key={`${g.key}:${g.hits.length}`}
                        aria-label={`${g.label} reaction`}
                        className={cn("text-sm leading-none drop-shadow", `tl-react-${g.key}`)}
                      >
                        {g.glyph}
                        {g.hits.length > 1 && (
                          <span className="ml-0.5 font-mono text-[10px]">{g.hits.length}</span>
                        )}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        </div>
      </div>

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-xs">
          <DialogHeader>
            <DialogTitle>Note options</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="grid grid-cols-5 gap-1">
              {REACTIONS.map((r) => {
                const active = reactions.some(
                  (x) => x.note_id === selected.id && x.account_id === meId && x.reaction === r.key,
                );
                return (
                  <button
                    key={r.key}
                    type="button"
                    aria-label={r.label}
                    title={r.label}
                    onClick={() => void react(selected, r.key)}
                    className={cn(
                      "rounded-lg p-1.5 text-xl transition-colors hover:bg-muted",
                      active && "bg-primary/15 ring-1 ring-primary",
                    )}
                  >
                    {r.glyph}
                  </button>
                );
              })}
            </div>
          )}
          <div className="flex flex-col gap-2">
            {selected && selected.author_id === meId && (
              <>
                <Button
                  variant="secondary"
                  className="justify-start"
                  onClick={() => {
                    setEditDraft(selected.body ?? "");
                    setEditing(selected);
                    setSelected(null);
                  }}
                >
                  <Pencil className="mr-2 h-4 w-4" /> Edit
                </Button>
                <Button
                  variant="destructive"
                  className="justify-start"
                  onClick={() => void unsend(selected)}
                >
                  <Trash2 className="mr-2 h-4 w-4" /> Pull back for everyone
                </Button>
              </>
            )}
            {selected &&
              reactions.some((x) => x.note_id === selected.id && x.account_id === meId) && (
                <Button
                  variant="secondary"
                  className="justify-start"
                  onClick={() => void dropReaction(selected)}
                >
                  <Trash2 className="mr-2 h-4 w-4" /> Delete reaction
                </Button>
              )}
            <Button
              variant="ghost"
              className="justify-start"
              onClick={() => selected && void hideForMe(selected)}
            >
              <EyeOff className="mr-2 h-4 w-4" /> Remove just for me
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Edit note</DialogTitle>
          </DialogHeader>
          <Textarea
            value={editDraft}
            onChange={(e) => setEditDraft(e.target.value)}
            className="min-h-24"
          />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button onClick={() => void saveEdit()}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {busy && pending.length > 0 && (
        <p role="status" className="py-1 text-xs text-muted-foreground">Uploading… {uploadProgress}%</p>
      )}
      {pending.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {pending.map((p) => (
            <div
              key={p.previewUrl}
              className="flex items-center gap-2 rounded-xl border border-border bg-muted/50 p-2"
            >
              {p.kind === "photo" ? (
                <img
                  src={p.previewUrl}
                  alt="Attachment preview"
                  className="h-14 w-14 rounded-lg object-cover"
                />
              ) : p.kind === "video" ? (
                <video
                  src={p.previewUrl}
                  muted
                  playsInline
                  className="h-14 w-14 rounded-lg bg-black object-cover"
                />
              ) : (
                <audio src={p.previewUrl} controls className="h-9 w-40" />
              )}
              <span className="max-w-24 truncate text-xs text-muted-foreground">
                {p.kind === "photo"
                  ? "Photo ready"
                  : p.kind === "video"
                    ? "Video ready"
                    : `Recording · ${durationLabel(p.seconds ?? 0)}`}
              </span>
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7 shrink-0"
                disabled={busy}
                onClick={() => dropPending(p.previewUrl)}
                aria-label="Discard attachment"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {recording && (
        <div className="mb-2 flex items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-3 py-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
          <span className="font-mono text-xs text-primary">
            Recording · {durationLabel(recSeconds)}
          </span>
        </div>
      )}

      <form
        className="flex items-center gap-1 border-t border-border pt-3 sm:gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void deliver();
        }}
      >
        <input
          ref={pickRef}
          disabled={busy}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            Array.from(e.target.files ?? []).forEach(onPick);
            e.target.value = "";
          }}
        />
        <input
          ref={captureRef}
          disabled={busy}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            onPick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <input
          ref={videoRef}
          disabled={busy}
          type="file"
          accept="video/*"
          multiple
          className="hidden"
          onChange={(e) => {
            Array.from(e.target.files ?? []).forEach(onPick);
            e.target.value = "";
          }}
        />
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-9 w-9 shrink-0 rounded-full sm:h-11 sm:w-11"
          disabled={busy}
          onClick={() => pickRef.current?.click()}
          aria-label="Attach a photo"
        >
          <ImagePlus className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-9 w-9 shrink-0 rounded-full sm:h-11 sm:w-11"
          disabled={busy}
          onClick={() => captureRef.current?.click()}
          aria-label="Take a photo"
        >
          <Camera className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-9 w-9 shrink-0 rounded-full sm:h-11 sm:w-11"
          disabled={busy}
          onClick={() => videoRef.current?.click()}
          aria-label="Attach a video"
        >
          <Clapperboard className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant={recording ? "default" : "ghost"}
          className="h-9 w-9 shrink-0 rounded-full sm:h-11 sm:w-11"
          disabled={busy}
          onClick={() => (recording ? stopRecording() : void startRecording())}
          aria-label={recording ? "Stop recording" : "Record your voice"}
        >
          {recording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </Button>
        <textarea
          ref={draftRef}
          disabled={busy}
          value={draft}
          rows={1}
          onChange={(e) => {
            setDraft(e.target.value);
            const el = e.currentTarget;
            el.style.height = "auto";
            el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
          }}
          placeholder="Note to the loop"
          className="bg-muted border-border min-h-11 max-h-32 min-w-0 flex-1 resize-none rounded-3xl border px-4 py-2.5 text-sm leading-5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <Button
          type="submit"
          size="icon"
          className="h-9 w-9 shrink-0 rounded-full sm:h-11 sm:w-11"
          disabled={busy || recording || (!draft.trim() && pending.length === 0)}
          aria-label="Deliver note"
        >
          <DeliverIcon className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
