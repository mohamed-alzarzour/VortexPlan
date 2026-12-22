"use client";

import React, { useState } from "react";
import {
  FileText,
  Globe,
  Link2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useVortexStore } from "@/store/vortexStore";
import { TRANSLATIONS } from "@/lib/i18n";

function getDomainInfo(rawUrl: string): { host: string; initial: string } {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.replace(/^www\./, "");
    return {
      host,
      initial: (host[0] || "L").toUpperCase(),
    };
  } catch {
    return {
      host: rawUrl,
      initial: (rawUrl[0] || "L").toUpperCase(),
    };
  }
}

export function NotesLinksDrawer() {
  const {
    notesDrawerOpen,
    setNotesDrawerOpen,
    notes,
    links,
    settings,
    addNote,
    deleteNote,
    addLink,
    deleteLink,
  } = useVortexStore();

  const t = TRANSLATIONS[settings.language];
  const [noteInput, setNoteInput] = useState("");
  const [addingLink, setAddingLink] = useState(false);
  const [linkTitle, setLinkTitle] = useState("");
  const [linkUrl, setLinkUrl] = useState("");

  if (!notesDrawerOpen) return null;

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    await addNote(noteInput);
    setNoteInput("");
  };

  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkTitle.trim() || !linkUrl.trim()) return;
    await addLink(linkTitle, linkUrl);
    setLinkTitle("");
    setLinkUrl("");
    setAddingLink(false);
  };

  return (
    <aside
      aria-label={t.notesLinks.panelTitle}
      className="fixed inset-x-0 bottom-0 top-14 sm:top-16 z-40 md:sticky md:top-16 md:inset-auto md:z-20 w-full md:w-[340px] lg:w-[380px] md:h-[calc(100vh-4rem)] shrink-0 border-s border-[var(--border)] bg-[var(--surface-strong)] md:bg-[var(--surface)] backdrop-blur-xl flex flex-col overflow-hidden vp-pb-safe"
    >
      {/* Top Panel Header */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border)] shrink-0">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-[var(--accent)]" />
          <h2 className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
            {t.notesLinks.panelTitle}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setNotesDrawerOpen(false)}
          aria-label={t.actions.close}
          className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* UPPER SECTION: Note Windows (Scrollable) */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-3">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-mono uppercase tracking-widest text-[var(--text-muted)]">
            {t.notesLinks.notesTab}
          </span>
          <span className="text-[11px] font-mono text-[var(--text-muted)]">
            {notes.length}
          </span>
        </div>

        {/* Quick Add Note Input */}
        <form onSubmit={handleAddNote} className="relative">
          <textarea
            rows={2}
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (noteInput.trim()) {
                  void addNote(noteInput);
                  setNoteInput("");
                }
              }
            }}
            placeholder={t.notesLinks.notePlaceholder}
            className="w-full pe-11 px-3.5 py-2.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] resize-none transition-colors"
          />
          <button
            type="submit"
            disabled={!noteInput.trim()}
            aria-label={t.actions.addNote}
            className="absolute bottom-2.5 end-2.5 w-7 h-7 rounded-xl vp-btn-primary flex items-center justify-center disabled:opacity-35 transition-opacity cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.4]" />
          </button>
        </form>

        {/* Stacked Note Windows */}
        <div className="space-y-2.5">
          {notes.map((note) => (
            <div
              key={note.id}
              className="group relative rounded-2xl p-3.5 bg-[var(--surface-subtle)] border border-[var(--border)] hover:border-[var(--border-strong)] transition-all"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs leading-relaxed text-[var(--text-primary)] whitespace-pre-wrap break-words flex-1">
                  {note.content}
                </p>
                <button
                  type="button"
                  onClick={() => deleteNote(note.id)}
                  aria-label={t.actions.delete}
                  className="p-1 rounded-lg text-[var(--text-muted)] opacity-60 md:opacity-0 group-hover:opacity-100 hover:text-rose-400 hover:bg-rose-500/10 transition-all shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}

          {notes.length === 0 && (
            <div className="rounded-2xl border border-dashed border-[var(--border)] p-6 text-center text-xs text-[var(--text-muted)]">
              {t.notesLinks.emptyNotes}
            </div>
          )}
        </div>
      </div>

      {/* LOWER SECTION: Bookmark Link Squares directly underneath Notes! */}
      <div className="shrink-0 border-t border-[var(--border)] bg-[var(--surface-subtle)]/70 px-4 py-4 space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-[var(--text-muted)]">
            <Link2 className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>{t.notesLinks.linksTab}</span>
          </div>
          <span className="text-[11px] font-mono text-[var(--text-muted)]">
            {links.length}
          </span>
        </div>

        {/* Inline Add Bookmark Form (expands smoothly when clicking the + square) */}
        {addingLink && (
          <form
            onSubmit={handleAddLink}
            className="p-3 rounded-2xl bg-[var(--surface-strong)] border border-[var(--border-strong)] space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[var(--text-primary)]">
                {t.notesLinks.addBookmark}
              </span>
              <button
                type="button"
                onClick={() => setAddingLink(false)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <input
              type="text"
              autoFocus
              required
              value={linkTitle}
              onChange={(e) => setLinkTitle(e.target.value)}
              placeholder={t.notesLinks.linkTitlePlaceholder}
              className="w-full px-3 py-1.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
            <input
              type="text"
              required
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder={t.notesLinks.linkUrlPlaceholder}
              className="w-full px-3 py-1.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-xs font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
            <div className="flex justify-end gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => setAddingLink(false)}
                className="px-3 py-1 rounded-lg text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                {t.actions.cancel}
              </button>
              <button
                type="submit"
                className="px-3 py-1 rounded-lg vp-btn-primary text-[11px] font-semibold cursor-pointer"
              >
                {t.actions.save}
              </button>
            </div>
          </form>
        )}

        {/* Bookmark Squares Grid — Last Square is ALWAYS the + Button! */}
        <div className="grid grid-cols-4 gap-2.5 max-h-[210px] overflow-y-auto pr-0.5">
          {links.map((link) => {
            const { host, initial } = getDomainInfo(link.url);
            return (
              <div
                key={link.id}
                className="group relative aspect-square rounded-2xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] transition-all overflow-hidden"
              >
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`${link.title} (${host})`}
                  className="w-full h-full p-2 flex flex-col items-center justify-center gap-1.5 text-center"
                >
                  <span className="w-8 h-8 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center font-mono text-sm font-bold group-hover:scale-105 transition-transform">
                    {initial === "L" ? <Globe className="w-4 h-4" /> : initial}
                  </span>
                  <span className="w-full text-[10px] font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] truncate leading-tight">
                    {link.title}
                  </span>
                </a>

                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    deleteLink(link.id);
                  }}
                  aria-label={t.actions.delete}
                  className="absolute top-1 end-1 w-5 h-5 rounded-full bg-[var(--surface-strong)]/90 border border-[var(--border)] flex items-center justify-center text-[var(--text-muted)] opacity-0 group-hover:opacity-100 hover:text-rose-400 transition-opacity cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}

          {/* Final Square: Always the + Add Bookmark Square */}
          <button
            type="button"
            onClick={() => setAddingLink((v) => !v)}
            title={t.notesLinks.addBookmark}
            aria-label={t.notesLinks.addBookmark}
            className={`aspect-square rounded-2xl border border-dashed flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
              addingLink
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--border-strong)] bg-[var(--surface)]/50 text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            }`}
          >
            <Plus className="w-5 h-5 stroke-[2.2]" />
          </button>
        </div>
      </div>
    </aside>
  );
}
