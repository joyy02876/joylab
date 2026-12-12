import { ensureSchema, getDb, newId, nowIso } from "@/db/client";
import {
  activities,
  boards,
  clients,
  connections,
  elements,
  projects,
  tasks,
} from "@/db/schema";

function daysAgo(days: number, hour = 10): string {
  const date = new Date(Date.now() - days * 86_400_000);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

function inDays(days: number): string {
  const date = new Date(Date.now() + days * 86_400_000);
  return date.toISOString().slice(0, 10);
}

function el(
  boardId: string,
  type: string,
  x: number,
  y: number,
  width: number,
  height: number,
  content: Record<string, unknown>,
  zIndex = 1,
) {
  return {
    id: newId(),
    boardId,
    type,
    x,
    y,
    width,
    height,
    rotation: 0,
    zIndex,
    content: JSON.stringify(content),
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
}

export async function seedExampleWorkspace() {
  await ensureSchema();
  const db = getDb();
  const now = nowIso();

  const clientMarlow = { id: newId(), name: "Marlow & Co.", company: "Marlow & Co.", email: "studio@marlow.co", phone: "", notes: "Coastal apparel. Prefers warm, analogue references.", createdAt: daysAgo(90), updatedAt: daysAgo(20) };
  const clientAster = { id: newId(), name: "Aster Reid", company: "Aster Studio", email: "aster@asterstudio.com", phone: "", notes: "Brand film client. Fast approvals, tight deadlines.", createdAt: daysAgo(60), updatedAt: daysAgo(5) };
  const clientInes = { id: newId(), name: "Ines Duarte", company: "Field Notes Press", email: "ines@fieldnotes.press", phone: "", notes: "Independent publisher. Slow, considered process.", createdAt: daysAgo(120), updatedAt: daysAgo(40) };

  const p1 = {
    id: newId(),
    title: "Tidal Sessions — Golden Hour",
    description: "A coastal campaign about the hour between work and night. Twelve frames for print, plus a short social cut.",
    objective: "Deliver a warm, cinematic image system for Marlow's SS27 coast collection without falling into cliché beach photography.",
    brief:
      "Marlow wants the campaign to feel like the last hour of a long day, not a summer postcard. Direction words: quiet, sun-bleached, patient. Deliverables: 12 final frames (print), 1 vertical social cut, 1 contact sheet. Location: north jetty and dunes. Shoot window is one evening, so the shot list has to be tight.",
    status: "active",
    type: "photography",
    clientId: clientMarlow.id,
    coverColor: "#c98f5a",
    startDate: inDays(-24),
    dueDate: inDays(12),
    completedAt: null,
    createdAt: daysAgo(26, 9),
    updatedAt: daysAgo(1, 17),
  };

  const p2 = {
    id: newId(),
    title: "Aster — “Still Running” Brand Film",
    description: "60-second brand film about consistency. One runner, one city, no voiceover until the final line.",
    objective: "Make consistency feel cinematic rather than motivational. 60s hero cut, 15s vertical, 6s bumper.",
    brief: "No slow-motion hero shots. The running should look like work, not triumph. Sound design carries the film: breath, feet, city. Client review mid-week.",
    status: "review",
    type: "film",
    clientId: clientAster.id,
    coverColor: "#8fa3b8",
    startDate: inDays(-16),
    dueDate: inDays(5),
    completedAt: null,
    createdAt: daysAgo(18, 11),
    updatedAt: daysAgo(2, 15),
  };

  const p3 = {
    id: newId(),
    title: "Field Notes — Issue 03",
    description: "A print issue about slowness, built from three years of unplaced photographs and half-finished essays.",
    objective: "Turn an archive of loose material into a coherent 96-page issue with a visual system that can survive future issues.",
    brief: "",
    status: "idea",
    type: "design",
    clientId: clientInes.id,
    coverColor: "#9a8f7a",
    startDate: null,
    dueDate: inDays(45),
    completedAt: null,
    createdAt: daysAgo(6, 14),
    updatedAt: daysAgo(6, 16),
  };

  const p4 = {
    id: newId(),
    title: "Salt & Static — Editorial",
    description: "Eight-page editorial on salt-flat drag racing. Completed and delivered.",
    objective: "Capture speed and heat without freezing the motion.",
    brief: "Shot over two days. Delivered 8 pages plus 30 selects.",
    status: "completed",
    type: "photography",
    clientId: clientInes.id,
    coverColor: "#b0765a",
    startDate: inDays(-80),
    dueDate: inDays(-42),
    completedAt: daysAgo(40, 12),
    createdAt: daysAgo(82, 9),
    updatedAt: daysAgo(40, 12),
  };

  const b1 = { id: newId(), projectId: p1.id, title: "Tidal — Visual Direction", description: "Light, texture and palette for the coastal shoot.", kind: "moodboard", createdAt: daysAgo(25), updatedAt: daysAgo(1) };
  const b2 = { id: newId(), projectId: p2.id, title: "Still Running — Storyboard", description: "Opening 60 seconds, shot by shot.", kind: "storyboard", createdAt: daysAgo(15), updatedAt: daysAgo(3) };
  const b3 = { id: newId(), projectId: p2.id, title: "Aster — Shoot Plan", description: "Call sheet and shot list for the single shoot day.", kind: "planning", createdAt: daysAgo(14), updatedAt: daysAgo(4) };
  const b4 = { id: newId(), projectId: p3.id, title: "Issue 03 — Research", description: "References, printers and essays worth building on.", kind: "research", createdAt: daysAgo(5), updatedAt: daysAgo(5) };
  const b5 = { id: newId(), projectId: p4.id, title: "Salt & Static — Selects", description: "Final direction from the delivered edit.", kind: "moodboard", createdAt: daysAgo(50), updatedAt: daysAgo(40) };

  const elementRows = [
    el(b1.id, "heading", 60, 40, 520, 56, { text: "Tidal — visual direction", level: 1 }, 3),
    el(b1.id, "note", 60, 120, 300, 150, {
      text: "The hour between work and night. Warm low sun, salt haze, no hard shadows. Skin stays natural — no orange grading.",
    }, 2),
    el(b1.id, "image", 400, 110, 300, 380, {
      src: "/seed/tidal-01.jpg",
      caption: "Low sun through haze — reference for backlight",
    }, 1),
    el(b1.id, "image", 740, 140, 260, 330, {
      src: "/seed/tidal-02.jpg",
      caption: "Salt texture and foam detail",
    }, 1),
    el(b1.id, "image", 1040, 110, 260, 330, {
      src: "/seed/tidal-03.jpg",
      caption: "Fabric movement in wind",
    }, 1),
    el(b1.id, "palette", 60, 310, 300, 170, {
      title: "Golden hour palette",
      colors: ["#D9A15F", "#C9784E", "#8C6A4F", "#3E4A46", "#EDE3D2"],
    }, 2),
    el(b1.id, "checklist", 400, 530, 280, 210, {
      title: "Before the shoot",
      items: [
        { id: newId(), text: "Scout jetty at 16:30", done: true },
        { id: newId(), text: "Test backlight with 85mm", done: true },
        { id: newId(), text: "Confirm tide chart", done: false },
      ],
    }, 2),
    el(b1.id, "note", 740, 510, 260, 120, {
      text: "Direction words: quiet, sun-bleached, patient. If it looks like a postcard, cut it.",
    }, 2),

    el(b2.id, "heading", 60, 50, 500, 52, { text: "Still Running — opening 60s", level: 1 }, 2),
    el(b2.id, "note", 60, 130, 220, 130, { text: "01 — Empty track at dawn. Wide. Ambient wind only." }, 1),
    el(b2.id, "note", 320, 130, 220, 130, { text: "02 — Runner's hands tying laces. Macro, shallow focus." }, 1),
    el(b2.id, "note", 580, 130, 220, 130, { text: "03 — First stride, side tracking. 24mm, 120fps." }, 1),
    el(b2.id, "note", 840, 130, 220, 130, { text: "04 — City wakes behind, runner stays in frame." }, 1),
    el(b2.id, "note", 1100, 130, 220, 130, { text: "05 — Text: “Still running.” Cut to black." }, 1),
    el(b2.id, "checklist", 60, 310, 300, 190, {
      title: "Coverage gaps",
      items: [
        { id: newId(), text: "Establishing shot of skyline", done: false },
        { id: newId(), text: "Feet on wet asphalt", done: false },
        { id: newId(), text: "Coach reaction shot", done: true },
      ],
    }, 2),
    el(b2.id, "note", 400, 310, 280, 110, {
      text: "Narrative risk: the film has no obstacle. Add one small failure before the final run.",
    }, 2),

    el(b3.id, "heading", 60, 40, 460, 48, { text: "Shoot day — 12 Dec", level: 1 }, 2),
    el(b3.id, "checklist", 60, 110, 320, 230, {
      title: "Call sheet",
      items: [
        { id: newId(), text: "05:40 — Location access", done: true },
        { id: newId(), text: "06:10 — Track wide, dawn", done: true },
        { id: newId(), text: "07:30 — Laces / hands macro", done: false },
        { id: newId(), text: "09:00 — City background pass", done: false },
      ],
    }, 1),
    el(b3.id, "note", 420, 110, 300, 140, {
      text: "Camera A: 24mm for tracking. Camera B: 85mm for hands and breath. Keep the 50mm in the bag — we keep losing time on lens changes.",
    }, 1),

    el(b4.id, "heading", 60, 40, 460, 48, { text: "Issue 03 — research", level: 1 }, 2),
    el(b4.id, "link", 60, 120, 320, 130, {
      title: "It's Nice That — print issue design",
      url: "https://www.itsnicethat.com",
      description: "Reference for restrained editorial grids and type scale.",
    }, 1),
    el(b4.id, "link", 60, 270, 320, 130, {
      title: "Are.na — slowness channel",
      url: "https://www.are.na",
      description: "Ongoing collection of quiet visual references.",
    }, 1),
    el(b4.id, "note", 420, 120, 300, 160, {
      text: "Thread: the archive already has a visual grammar — salt, low contrast, hands. The issue should follow that, not invent a new style.",
    }, 1),
    el(b4.id, "checklist", 420, 310, 300, 160, {
      title: "Open questions",
      items: [
        { id: newId(), text: "Reuse the Tidal palette?", done: false },
        { id: newId(), text: "Ask Ines about paper budget", done: false },
      ],
    }, 1),

    el(b5.id, "heading", 60, 40, 460, 48, { text: "Salt & Static — selects", level: 1 }, 2),
    el(b5.id, "image", 60, 120, 320, 400, { src: "/seed/salt-01.jpg", caption: "Frame 04 — heat haze, pan blur" }, 1),
    el(b5.id, "note", 420, 120, 280, 140, {
      text: "The strongest frames kept motion imperfect. Next time: budget for one extra hour at the start of the day.",
    }, 1),
  ];

  const taskRows = [
    { id: newId(), projectId: p1.id, title: "Lock the shot list for the tidal sequence", notes: "", status: "doing", priority: "high", dueDate: inDays(2), completedAt: null, createdAt: daysAgo(8), updatedAt: daysAgo(1) },
    { id: newId(), projectId: p1.id, title: "Scout the north jetty at low tide", notes: "Check access gate and parking.", status: "todo", priority: "high", dueDate: inDays(1), completedAt: null, createdAt: daysAgo(10), updatedAt: daysAgo(2) },
    { id: newId(), projectId: p1.id, title: "Send lighting references to Marlow", notes: "", status: "todo", priority: "normal", dueDate: inDays(4), completedAt: null, createdAt: daysAgo(5), updatedAt: daysAgo(5) },
    { id: newId(), projectId: p1.id, title: "Confirm permits for the dunes", notes: "", status: "done", priority: "normal", dueDate: inDays(-2), completedAt: daysAgo(2), createdAt: daysAgo(20), updatedAt: daysAgo(2) },
    { id: newId(), projectId: p2.id, title: "Finish sound design pass", notes: "Breath and room tone still too clean.", status: "doing", priority: "high", dueDate: inDays(3), completedAt: null, createdAt: daysAgo(7), updatedAt: daysAgo(1) },
    { id: newId(), projectId: p2.id, title: "Color grade opening sequence", notes: "", status: "todo", priority: "high", dueDate: inDays(6), completedAt: null, createdAt: daysAgo(6), updatedAt: daysAgo(2) },
    { id: newId(), projectId: p2.id, title: "Cut the 15s vertical version", notes: "", status: "todo", priority: "normal", dueDate: inDays(8), completedAt: null, createdAt: daysAgo(4), updatedAt: daysAgo(4) },
    { id: newId(), projectId: p2.id, title: "Client review round 2", notes: "", status: "done", priority: "normal", dueDate: inDays(-1), completedAt: daysAgo(2), createdAt: daysAgo(12), updatedAt: daysAgo(2) },
    { id: newId(), projectId: p3.id, title: "Choose paper stock with Ines", notes: "", status: "todo", priority: "normal", dueDate: inDays(10), completedAt: null, createdAt: daysAgo(5), updatedAt: daysAgo(5) },
    { id: newId(), projectId: p3.id, title: "Sketch a 96-page grid", notes: "", status: "todo", priority: "low", dueDate: inDays(14), completedAt: null, createdAt: daysAgo(5), updatedAt: daysAgo(5) },
    { id: newId(), projectId: p4.id, title: "Deliver final selects", notes: "", status: "done", priority: "normal", dueDate: inDays(-45), completedAt: daysAgo(44), createdAt: daysAgo(60), updatedAt: daysAgo(44) },
    { id: newId(), projectId: p4.id, title: "Archive and back up the card", notes: "", status: "done", priority: "normal", dueDate: inDays(-43), completedAt: daysAgo(43), createdAt: daysAgo(60), updatedAt: daysAgo(43) },
  ];

  const connectionRows = [
    { id: newId(), fromType: "project", fromId: p3.id, toType: "project", toId: p1.id, label: "palette inspired by", createdAt: daysAgo(5) },
    { id: newId(), fromType: "board", fromId: b4.id, toType: "board", toId: b1.id, label: "reuses visual grammar", createdAt: daysAgo(5) },
    { id: newId(), fromType: "project", fromId: p1.id, toType: "client", toId: clientMarlow.id, label: "client", createdAt: daysAgo(26) },
    { id: newId(), fromType: "project", fromId: p2.id, toType: "client", toId: clientAster.id, label: "client", createdAt: daysAgo(18) },
    { id: newId(), fromType: "project", fromId: p3.id, toType: "client", toId: clientInes.id, label: "client", createdAt: daysAgo(6) },
    { id: newId(), fromType: "project", fromId: p4.id, toType: "client", toId: clientInes.id, label: "client", createdAt: daysAgo(82) },
  ];

  const activityRows = [
    { id: newId(), projectId: p1.id, boardId: null, type: "project.created", summary: "Created project “Tidal Sessions — Golden Hour”", createdAt: daysAgo(26, 9) },
    { id: newId(), projectId: p1.id, boardId: b1.id, type: "board.created", summary: "Created board “Tidal — Visual Direction”", createdAt: daysAgo(25, 10) },
    { id: newId(), projectId: p1.id, boardId: null, type: "task.completed", summary: "Completed task “Confirm permits for the dunes”", createdAt: daysAgo(2, 16) },
    { id: newId(), projectId: p1.id, boardId: b1.id, type: "board.updated", summary: "Refined the visual direction board", createdAt: daysAgo(1, 17) },
    { id: newId(), projectId: p2.id, boardId: null, type: "project.created", summary: "Created project “Aster — “Still Running” Brand Film”", createdAt: daysAgo(18, 11) },
    { id: newId(), projectId: p2.id, boardId: b2.id, type: "board.created", summary: "Created board “Still Running — Storyboard”", createdAt: daysAgo(15, 12) },
    { id: newId(), projectId: p2.id, boardId: null, type: "task.completed", summary: "Completed task “Client review round 2”", createdAt: daysAgo(2, 15) },
    { id: newId(), projectId: p3.id, boardId: null, type: "project.created", summary: "Created project “Field Notes — Issue 03”", createdAt: daysAgo(6, 14) },
    { id: newId(), projectId: p3.id, boardId: b4.id, type: "board.created", summary: "Created board “Issue 03 — Research”", createdAt: daysAgo(5, 9) },
    { id: newId(), projectId: p4.id, boardId: null, type: "project.created", summary: "Created project “Salt & Static — Editorial”", createdAt: daysAgo(82, 9) },
    { id: newId(), projectId: p4.id, boardId: null, type: "project.completed", summary: "Completed “Salt & Static — Editorial”", createdAt: daysAgo(40, 12) },
  ];

  await db.transaction(async (tx) => {
    await tx.insert(clients).values([clientMarlow, clientAster, clientInes]).run();
    await tx.insert(projects).values([p1, p2, p3, p4]).run();
    await tx.insert(boards).values([b1, b2, b3, b4, b5]).run();
    await tx.insert(elements).values(elementRows).run();
    await tx.insert(tasks).values(taskRows).run();
    await tx.insert(connections).values(connectionRows).run();
    await tx.insert(activities).values(activityRows).run();
  });

  return { projects: 4, boards: 5, elements: elementRows.length, tasks: taskRows.length };
}
