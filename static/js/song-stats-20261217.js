/*
 * song-stats: setlist-data.json から曲ごとの披露記録を作る（曲ページ・楽曲データページ共通）
 *
 * 数え方（2026-12-17 ユーザー指定）
 *   - セットリストに出てきた回数をすべて数える（ツアーは日付ごと、1部/2部・同じ日の 2 回目も別に 1 回）
 *     schedule の "2024.07.14,15" "2024.08.31,09.01" は日ごとに分ける
 *   - [リハ]・アレンジ・コラボ版も元の曲として数える（曲ページのリストで display の表記を書き足す）
 *   - 数えないもの: タイトルが【中止】の公演、曲 ID のない行（カバー・MC 等）
 *   - 今日より後の日付は「予定」（回数・初披露・最終披露には含めず、リストに【予定】で出す）
 *
 * 使い方
 *   const stats = SongStats.build(setlistData, new Date());
 *   stats["otomodachi"] = { count, first, last, daysSince, performed: [...], upcoming: [...] }
 *   performed / upcoming の要素 = { date: "2024.07.14", liveId, liveTitle, place, part, display, seq }
 *     （新しい順。同じ日はセットリストの後ろのものが先 = 2部 → 1部 → リハ）
 *     part: 直前の <1部> <映画撮影> などの区切り（"1部 映画撮影" のように連結）。なければ ""
 *   SongStats.note(entry, title): display から曲名を除いた補足（"リハ（ワンコーラス）" "Band arrange ver." 等）
 */
window.SongStats = (function () {

    function pad(n) {
        return String(n).padStart(2, "0");
    }

    // "2024.08.31,09.01 千葉" → { dates: ["2024.08.31", "2024.09.01"], place: "千葉" }
    function parseSchedule(text) {
        const s = String(text).trim();
        const sp = s.indexOf(" ");
        const head = sp < 0 ? s : s.slice(0, sp);
        const place = sp < 0 ? "" : s.slice(sp + 1).trim();
        const dates = [];
        let y, m;
        head.split(",").forEach(function (p, i) {
            const nums = p.split(".").map(Number);
            let d;
            if (i === 0 || nums.length === 3) {
                [y, m, d] = nums;
            } else if (nums.length === 2) {
                [m, d] = nums;
            } else {
                d = nums[0];
            }
            if (!y || !m || !d) return;
            dates.push(`${y}.${pad(m)}.${pad(d)}`);
        });
        return { dates: dates, place: place };
    }

    function dayNumber(dateStr) {
        const [y, m, d] = dateStr.split(".").map(Number);
        return Date.UTC(y, m - 1, d) / 86400000;
    }

    function todayStr(now) {
        return `${now.getFullYear()}.${pad(now.getMonth() + 1)}.${pad(now.getDate())}`;
    }

    // セクション内の曲を、直前の区切り（<1部> <映画撮影> 等）付きで並べる
    function songsWithPart(songs) {
        const out = [];
        let part = "", sub = "";
        (songs || []).forEach(function (song) {
            if (typeof song === "string") {
                const m = !/^<\/?[a-zA-Z]/.test(song) && song.match(/^<([^<>]+)>$/);
                if (m) {
                    if (/^\d+部/.test(m[1])) {
                        part = m[1];
                        sub = "";
                    } else {
                        sub = m[1];
                    }
                }
                return;
            }
            if (song && song.id) {
                out.push({ id: song.id, display: song.display || "", part: [part, sub].filter(Boolean).join(" ") });
            }
        });
        return out;
    }

    // 新しい順。同じ日はセットリストの後ろにあるもの（2部 → 1部 → リハ）を先に
    function byNewest(a, b) {
        if (a.date !== b.date) return a.date < b.date ? 1 : -1;
        return b.seq - a.seq;
    }

    function build(setlistData, now) {
        const today = todayStr(now || new Date());
        const map = {}; // id → [entry]
        let seq = 0;    // setlist-data.json 内の出現順

        (setlistData.lives || []).forEach(function (live) {
            if (String(live.title).startsWith("【中止】")) return;
            (live.sections || []).forEach(function (sec) {
                const songs = songsWithPart(sec.songs);
                if (!songs.length) return;
                (sec.schedule || []).forEach(function (sch) {
                    const parsed = parseSchedule(sch);
                    parsed.dates.forEach(function (date) {
                        songs.forEach(function (s) {
                            (map[s.id] = map[s.id] || []).push({
                                date: date,
                                liveId: live.id,
                                liveTitle: live.title,
                                place: parsed.place,
                                part: s.part,
                                display: s.display,
                                seq: seq++
                            });
                        });
                    });
                });
            });
        });

        const result = {};
        Object.keys(map).forEach(function (id) {
            const all = map[id].slice().sort(byNewest);
            const performed = all.filter(e => e.date <= today);
            const upcoming = all.filter(e => e.date > today);
            const last = performed.length ? performed[0].date : null;
            result[id] = {
                count: performed.length,
                first: performed.length ? performed[performed.length - 1].date : null,
                last: last,
                daysSince: last ? dayNumber(today) - dayNumber(last) : null,
                performed: performed,
                upcoming: upcoming
            };
        });
        return result;
    }

    function empty() {
        return { count: 0, first: null, last: null, daysSince: null, performed: [], upcoming: [] };
    }

    // display の表記から曲名を除いた補足（テキスト。表示時はエスケープすること）
    function note(entry, title) {
        if (!entry.display) return "";
        let s = entry.display.replace(/<\/?[a-zA-Z][^>]*>/g, "");          // HTML タグ（色付きメンバー名の span 等）
        s = s.replace(/^\s*<新曲>\s*/, "【新曲】");
        if (title) {
            const plainTitle = String(title).replace(/<\/?[a-zA-Z][^>]*>/g, "");
            s = s.split(plainTitle).join(" ");
        }
        s = s.replace(/\[リハ\]/g, "リハ ")
            .replace(/【([^】]+)】/g, " $1 ")
            .replace(/\s+/g, " ").trim();
        const wrapped = s.match(/^（([^（）]*)）$/);              // 全体が（…）だけなら外す
        if (wrapped) s = wrapped[1];
        s = s.replace(/^リハ （/, "リハ（");
        return s;
    }

    // 経過日数の表示
    function formatDays(days) {
        if (days === null || days === undefined) return "-";
        if (days === 0) return "今日";
        return days + "日前";
    }

    return { build: build, empty: empty, note: note, parseSchedule: parseSchedule, formatDays: formatDays };
})();
