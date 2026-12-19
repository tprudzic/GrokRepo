/* Chess rules + search engine. Runs as a page script, a Web Worker, or a Node module. */
(function (root) {
  "use strict";

  var WHITE = 0;
  var BLACK = 1;
  var PAWN = 1;
  var KNIGHT = 2;
  var BISHOP = 3;
  var ROOK = 4;
  var QUEEN = 5;
  var KING = 6;

  var WK = 1;
  var WQ = 2;
  var BK = 4;
  var BQ = 8;

  var FLAG_CAPTURE = 1;
  var FLAG_EP = 2;
  var FLAG_CASTLE = 4;
  var FLAG_DOUBLE = 8;
  var FLAG_PROMO = 16;

  var MATE = 30000;
  var INF = 32000;
  var MAX_PLY = 64;
  var TT_SIZE = 1 << 18;
  var TT_MASK = TT_SIZE - 1;

  var KNIGHT_D = [-17, -15, -10, -6, 6, 10, 15, 17];
  var KING_D = [-9, -8, -7, -1, 1, 7, 8, 9];
  var BISHOP_D = [-9, -7, 7, 9];
  var ROOK_D = [-8, -1, 1, 8];

  var PIECE_CHAR = ".PNBRQK..pnbrqk";
  var START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

  var MG_VALUE = [0, 82, 337, 365, 477, 1025, 0];
  var EG_VALUE = [0, 94, 281, 297, 512, 936, 0];

  var MG_PAWN = [
    0, 0, 0, 0, 0, 0, 0, 0,
    98, 134, 61, 95, 68, 126, 34, -11,
    -6, 7, 26, 31, 65, 56, 25, -20,
    -14, 13, 6, 21, 23, 12, 17, -23,
    -27, -2, -5, 12, 17, 6, 10, -25,
    -26, -4, -4, -10, 3, 3, 33, -12,
    -35, -1, -20, -23, -15, 24, 38, -22,
    0, 0, 0, 0, 0, 0, 0, 0
  ];
  var EG_PAWN = [
    0, 0, 0, 0, 0, 0, 0, 0,
    178, 173, 158, 134, 147, 132, 165, 187,
    94, 100, 85, 67, 56, 53, 82, 84,
    32, 24, 13, 5, -2, 4, 17, 17,
    13, 9, -3, -7, -7, -8, 3, -1,
    4, 7, -6, 1, 0, -5, -1, -8,
    13, 8, 8, 10, 13, 0, 2, -7,
    0, 0, 0, 0, 0, 0, 0, 0
  ];
  var MG_KNIGHT = [
    -167, -89, -34, -49, 61, -97, -15, -107,
    -73, -41, 72, 36, 23, 62, 7, -17,
    -47, 60, 37, 65, 84, 129, 73, 44,
    -9, 17, 19, 53, 37, 69, 18, 22,
    -13, 4, 16, 13, 28, 19, 21, -8,
    -23, -9, 12, 10, 19, 17, 25, -16,
    -29, -53, -12, -3, -1, 18, -14, -19,
    -105, -21, -58, -33, -17, -28, -19, -23
  ];
  var EG_KNIGHT = [
    -58, -38, -13, -28, -31, -27, -63, -99,
    -25, -8, -25, -2, -9, -25, -24, -52,
    -24, -20, 10, 9, -1, -9, -19, -41,
    -17, 3, 22, 22, 22, 11, 8, -18,
    -18, -6, 16, 25, 16, 17, 4, -18,
    -23, -3, -1, 15, 10, -3, -20, -22,
    -42, -20, -10, -5, -2, -20, -23, -44,
    -29, -51, -23, -15, -22, -18, -50, -64
  ];
  var MG_BISHOP = [
    -29, 4, -82, -37, -25, -42, 7, -8,
    -26, 16, -18, -13, 30, 59, 18, -47,
    -16, 37, 43, 40, 35, 50, 37, -2,
    -4, 5, 19, 50, 37, 37, 7, -2,
    -6, 13, 13, 26, 34, 12, 10, 4,
    0, 15, 15, 15, 14, 27, 18, 10,
    4, 15, 16, 0, 7, 21, 33, 1,
    -33, -3, -14, -21, -13, -12, -39, -21
  ];
  var EG_BISHOP = [
    -14, -21, -11, -8, -7, -9, -17, -24,
    -8, -4, 7, -12, -3, -13, -4, -14,
    2, -8, 0, -1, -2, 6, 0, 4,
    -3, 9, 12, 9, 14, 10, 3, 2,
    -6, 3, 13, 19, 7, 10, -3, -9,
    -12, -3, 8, 10, 13, 3, -7, -15,
    -14, -18, -7, -1, 4, -9, -15, -27,
    -23, -9, -23, -5, -9, -16, -5, -17
  ];
  var MG_ROOK = [
    32, 42, 32, 51, 63, 9, 31, 43,
    27, 32, 58, 62, 80, 67, 26, 44,
    -5, 19, 26, 36, 17, 45, 61, 16,
    -24, -11, 7, 26, 24, 35, -8, -20,
    -36, -26, -12, -1, 9, -7, 6, -23,
    -45, -25, -16, -17, 3, 0, -5, -33,
    -44, -16, -20, -9, -1, 11, -6, -71,
    -19, -13, 1, 17, 16, 7, -37, -26
  ];
  var EG_ROOK = [
    13, 10, 18, 15, 12, 12, 8, 5,
    11, 13, 13, 11, -3, 3, 8, 3,
    7, 7, 7, 5, 4, -3, -5, -3,
    4, 3, 13, 1, 2, 1, -1, 2,
    3, 5, 8, 4, -5, -6, -8, -11,
    -4, 0, -5, -1, -7, -12, -8, -16,
    -6, -6, 0, 2, -9, -9, -11, -3,
    -9, 2, 3, -1, -5, -13, 4, -20
  ];
  var MG_QUEEN = [
    -28, 0, 29, 12, 59, 44, 43, 45,
    -24, -39, -5, 1, -16, 57, 28, 54,
    -13, -17, 7, 8, 29, 56, 47, 57,
    -27, -27, -16, -16, -1, 17, -2, 1,
    -9, -26, -9, -10, -2, -4, 3, -3,
    -14, 2, -11, -2, -5, 2, 14, 5,
    -35, -8, 11, 2, 8, 15, -3, 1,
    -1, -18, -9, 10, -15, -25, -31, -50
  ];
  var EG_QUEEN = [
    -9, 22, 22, 27, 27, 19, 10, 20,
    -17, 20, 32, 41, 58, 25, 30, 0,
    -20, 6, 9, 49, 47, 35, 19, 9,
    3, 22, 24, 45, 57, 40, 57, 36,
    -18, 28, 19, 47, 31, 34, 39, 23,
    -16, -27, 15, 6, 9, 17, 10, 5,
    -22, -23, -30, -16, -16, -23, -36, -32,
    -33, -28, -22, -43, -5, -32, -20, -41
  ];
  var MG_KING = [
    -65, 23, 16, -15, -56, -34, 2, 13,
    29, -1, -20, -7, -8, -4, -38, -29,
    -9, 24, 2, -16, -20, 6, 22, -22,
    -17, -20, -12, -27, -30, -25, -14, -36,
    -49, -1, -27, -39, -46, -44, -33, -51,
    -14, -14, -22, -46, -44, -30, -15, -27,
    1, 7, -8, -64, -43, -16, 9, 8,
    -15, 36, 12, -54, 8, -28, 24, 14
  ];
  var EG_KING = [
    -74, -35, -18, -18, -11, 15, 4, -17,
    -12, 17, 14, 17, 17, 38, 23, 11,
    10, 17, 23, 15, 20, 45, 44, 13,
    -8, 22, 24, 27, 26, 33, 26, 3,
    -18, -4, 21, 24, 27, 23, 9, -11,
    -19, -3, 11, 21, 23, 16, 7, -9,
    -27, -11, 4, 13, 14, 4, -5, -17,
    -53, -34, -21, -11, -28, -14, -24, -43
  ];

  var MG_PST = [null, MG_PAWN, MG_KNIGHT, MG_BISHOP, MG_ROOK, MG_QUEEN, MG_KING];
  var EG_PST = [null, EG_PAWN, EG_KNIGHT, EG_BISHOP, EG_ROOK, EG_QUEEN, EG_KING];

  var BOOK = buildBook();

  var zobristPiece = [];
  var zobristSide;
  var zobristCastle = [];
  var zobristEp = [];
  initZobrist();

  var tt = new Array(TT_SIZE);
  var killers = [];
  var history = [];
  var searchDeadline = 0;
  var searchNodes = 0;
  var searchStop = false;
  var searchStart = 0;

  function mulberry32(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0);
    };
  }

  function initZobrist() {
    var rnd = mulberry32(0xc0ffee);
    var i, sq;
    for (i = 0; i < 16; i++) {
      zobristPiece[i] = new Uint32Array(64);
      for (sq = 0; sq < 64; sq++) zobristPiece[i][sq] = rnd();
    }
    zobristSide = rnd();
    for (i = 0; i < 16; i++) zobristCastle[i] = rnd();
    for (i = 0; i < 8; i++) zobristEp[i] = rnd();
  }

  function colorOf(piece) {
    return piece >= 9 ? BLACK : WHITE;
  }

  function typeOf(piece) {
    return piece >= 9 ? piece - 8 : piece;
  }

  function makePiece(color, type) {
    return color === WHITE ? type : type + 8;
  }

  function fileOf(sq) {
    return sq & 7;
  }

  function rankOf(sq) {
    return sq >> 3;
  }

  function sqName(sq) {
    return "abcdefgh"[fileOf(sq)] + (rankOf(sq) + 1);
  }

  function parseSq(name) {
    return (name.charCodeAt(0) - 97) + ((name.charCodeAt(1) - 49) << 3);
  }

  function onBoardDelta(from, delta) {
    var to = from + delta;
    if (to < 0 || to > 63) return -1;
    var ff = fileOf(from);
    var tf = fileOf(to);
    var df = tf - ff;
    if (df < -2 || df > 2) return -1;
    return to;
  }

  function pstIndex(color, sq) {
    return color === WHITE ? ((7 - rankOf(sq)) << 3) + fileOf(sq) : sq;
  }

  function newPosition() {
    return {
      board: new Int8Array(64),
      side: WHITE,
      castle: 0,
      ep: -1,
      halfmove: 0,
      fullmove: 1,
      hash: 0,
      kings: [4, 60]
    };
  }

  function clonePosition(pos) {
    return {
      board: new Int8Array(pos.board),
      side: pos.side,
      castle: pos.castle,
      ep: pos.ep,
      halfmove: pos.halfmove,
      fullmove: pos.fullmove,
      hash: pos.hash,
      kings: [pos.kings[0], pos.kings[1]]
    };
  }

  function computeHash(pos) {
    var h = 0;
    var sq, piece;
    for (sq = 0; sq < 64; sq++) {
      piece = pos.board[sq];
      if (piece) h ^= zobristPiece[piece][sq];
    }
    if (pos.side === BLACK) h ^= zobristSide;
    h ^= zobristCastle[pos.castle];
    if (pos.ep >= 0) h ^= zobristEp[fileOf(pos.ep)];
    return h >>> 0;
  }

  function loadFen(fen) {
    var pos = newPosition();
    var parts = String(fen || START_FEN).trim().split(/\s+/);
    var rows = parts[0].split("/");
    var rank, file, i, ch, sq, map;
    map = { P: 1, N: 2, B: 3, R: 4, Q: 5, K: 6, p: 9, n: 10, b: 11, r: 12, q: 13, k: 14 };
    for (rank = 7; rank >= 0; rank--) {
      file = 0;
      var row = rows[7 - rank];
      for (i = 0; i < row.length; i++) {
        ch = row[i];
        if (ch >= "1" && ch <= "8") {
          file += ch.charCodeAt(0) - 48;
        } else {
          sq = (rank << 3) + file;
          pos.board[sq] = map[ch] || 0;
          if (ch === "K") pos.kings[WHITE] = sq;
          if (ch === "k") pos.kings[BLACK] = sq;
          file++;
        }
      }
    }
    pos.side = parts[1] === "b" ? BLACK : WHITE;
    pos.castle = 0;
    if (parts[2] && parts[2] !== "-") {
      if (parts[2].indexOf("K") >= 0) pos.castle |= WK;
      if (parts[2].indexOf("Q") >= 0) pos.castle |= WQ;
      if (parts[2].indexOf("k") >= 0) pos.castle |= BK;
      if (parts[2].indexOf("q") >= 0) pos.castle |= BQ;
    }
    pos.ep = parts[3] && parts[3] !== "-" ? parseSq(parts[3]) : -1;
    pos.halfmove = parts[4] ? parseInt(parts[4], 10) || 0 : 0;
    pos.fullmove = parts[5] ? parseInt(parts[5], 10) || 1 : 1;
    pos.hash = computeHash(pos);
    return pos;
  }

  function toFen(pos) {
    var fen = "";
    var rank, file, empty, piece;
    for (rank = 7; rank >= 0; rank--) {
      empty = 0;
      for (file = 0; file < 8; file++) {
        piece = pos.board[(rank << 3) + file];
        if (!piece) empty++;
        else {
          if (empty) {
            fen += empty;
            empty = 0;
          }
          fen += PIECE_CHAR[piece];
        }
      }
      if (empty) fen += empty;
      if (rank) fen += "/";
    }
    fen += pos.side === WHITE ? " w " : " b ";
    var c = "";
    if (pos.castle & WK) c += "K";
    if (pos.castle & WQ) c += "Q";
    if (pos.castle & BK) c += "k";
    if (pos.castle & BQ) c += "q";
    fen += (c || "-") + " ";
    fen += pos.ep >= 0 ? sqName(pos.ep) : "-";
    fen += " " + pos.halfmove + " " + pos.fullmove;
    return fen;
  }

  function startPosition() {
    return loadFen(START_FEN);
  }

  function isSquareAttacked(pos, sq, byColor) {
    var board = pos.board;
    var file = fileOf(sq);
    var rank = rankOf(sq);
    var i, to, piece, type, dir, f, r;

    if (byColor === WHITE) {
      if (rank > 0) {
        if (file > 0 && board[sq - 9] === 1) return true;
        if (file < 7 && board[sq - 7] === 1) return true;
      }
    } else {
      if (rank < 7) {
        if (file > 0 && board[sq + 7] === 9) return true;
        if (file < 7 && board[sq + 9] === 9) return true;
      }
    }

    var knight = makePiece(byColor, KNIGHT);
    for (i = 0; i < 8; i++) {
      to = onBoardDelta(sq, KNIGHT_D[i]);
      if (to >= 0 && board[to] === knight) return true;
    }

    var king = makePiece(byColor, KING);
    for (i = 0; i < 8; i++) {
      to = onBoardDelta(sq, KING_D[i]);
      if (to >= 0 && board[to] === king) return true;
    }

    var bishop = makePiece(byColor, BISHOP);
    var rook = makePiece(byColor, ROOK);
    var queen = makePiece(byColor, QUEEN);

    for (i = 0; i < 4; i++) {
      dir = BISHOP_D[i];
      f = file;
      r = rank;
      while (true) {
        f += dir === -9 || dir === 7 ? -1 : 1;
        r += dir < 0 ? -1 : 1;
        if (f < 0 || f > 7 || r < 0 || r > 7) break;
        to = (r << 3) + f;
        piece = board[to];
        if (piece) {
          type = typeOf(piece);
          if (colorOf(piece) === byColor && (type === BISHOP || type === QUEEN)) return true;
          break;
        }
      }
    }

    for (i = 0; i < 4; i++) {
      dir = ROOK_D[i];
      f = file;
      r = rank;
      while (true) {
        if (dir === -1) f--;
        else if (dir === 1) f++;
        else if (dir === -8) r--;
        else r++;
        if (f < 0 || f > 7 || r < 0 || r > 7) break;
        to = (r << 3) + f;
        piece = board[to];
        if (piece) {
          type = typeOf(piece);
          if (colorOf(piece) === byColor && (type === ROOK || type === QUEEN)) return true;
          break;
        }
      }
    }
    return false;
  }

  function inCheck(pos, color) {
    return isSquareAttacked(pos, pos.kings[color], color ^ 1);
  }

  function addMove(list, from, to, promo, flags, captured) {
    list.push({
      from: from,
      to: to,
      promo: promo || 0,
      flags: flags || 0,
      captured: captured || 0
    });
  }

  function addPromotions(list, from, to, flags, captured) {
    addMove(list, from, to, QUEEN, flags | FLAG_PROMO, captured);
    addMove(list, from, to, ROOK, flags | FLAG_PROMO, captured);
    addMove(list, from, to, BISHOP, flags | FLAG_PROMO, captured);
    addMove(list, from, to, KNIGHT, flags | FLAG_PROMO, captured);
  }

  function generatePseudo(pos, capturesOnly) {
    var list = [];
    var board = pos.board;
    var us = pos.side;
    var them = us ^ 1;
    var sq, piece, type, file, rank, to, dest, dir, f, r, i, captured;
    var forward = us === WHITE ? 8 : -8;
    var startRank = us === WHITE ? 1 : 6;
    var promoRank = us === WHITE ? 7 : 0;
    var capLeft = us === WHITE ? 7 : -9;
    var capRight = us === WHITE ? 9 : -7;

    for (sq = 0; sq < 64; sq++) {
      piece = board[sq];
      if (!piece || colorOf(piece) !== us) continue;
      type = typeOf(piece);
      file = fileOf(sq);
      rank = rankOf(sq);

      if (type === PAWN) {
        to = sq + forward;
        if (!capturesOnly && to >= 0 && to < 64 && !board[to]) {
          if (rankOf(to) === promoRank) addPromotions(list, sq, to, 0, 0);
          else {
            addMove(list, sq, to, 0, 0, 0);
            dest = sq + forward * 2;
            if (rank === startRank && !board[dest]) addMove(list, sq, dest, 0, FLAG_DOUBLE, 0);
          }
        }
        if (file > 0) {
          to = sq + capLeft;
          if (to >= 0 && to < 64) {
            captured = board[to];
            if (captured && colorOf(captured) === them) {
              if (rankOf(to) === promoRank) addPromotions(list, sq, to, FLAG_CAPTURE, captured);
              else addMove(list, sq, to, 0, FLAG_CAPTURE, captured);
            } else if (to === pos.ep) {
              addMove(list, sq, to, 0, FLAG_CAPTURE | FLAG_EP, makePiece(them, PAWN));
            }
          }
        }
        if (file < 7) {
          to = sq + capRight;
          if (to >= 0 && to < 64) {
            captured = board[to];
            if (captured && colorOf(captured) === them) {
              if (rankOf(to) === promoRank) addPromotions(list, sq, to, FLAG_CAPTURE, captured);
              else addMove(list, sq, to, 0, FLAG_CAPTURE, captured);
            } else if (to === pos.ep) {
              addMove(list, sq, to, 0, FLAG_CAPTURE | FLAG_EP, makePiece(them, PAWN));
            }
          }
        }
        continue;
      }

      if (type === KNIGHT || type === KING) {
        var deltas = type === KNIGHT ? KNIGHT_D : KING_D;
        for (i = 0; i < 8; i++) {
          to = onBoardDelta(sq, deltas[i]);
          if (to < 0) continue;
          captured = board[to];
          if (!captured) {
            if (!capturesOnly) addMove(list, sq, to, 0, 0, 0);
          } else if (colorOf(captured) === them) {
            addMove(list, sq, to, 0, FLAG_CAPTURE, captured);
          }
        }
        continue;
      }

      var dirs = type === BISHOP ? BISHOP_D : type === ROOK ? ROOK_D : KING_D;
      var nDirs = type === QUEEN ? 8 : 4;
      if (type === QUEEN) dirs = KING_D;
      for (i = 0; i < nDirs; i++) {
        dir = dirs[i];
        f = file;
        r = rank;
        while (true) {
          if (dir === -9 || dir === 7) f--;
          else if (dir === -7 || dir === 9) f++;
          else if (dir === -1) f--;
          else if (dir === 1) f++;
          if (dir === -9 || dir === -8 || dir === -7) r--;
          else if (dir === 7 || dir === 8 || dir === 9) r++;
          if (f < 0 || f > 7 || r < 0 || r > 7) break;
          to = (r << 3) + f;
          captured = board[to];
          if (!captured) {
            if (!capturesOnly) addMove(list, sq, to, 0, 0, 0);
          } else {
            if (colorOf(captured) === them) addMove(list, sq, to, 0, FLAG_CAPTURE, captured);
            break;
          }
        }
      }
    }

    if (!capturesOnly) generateCastling(pos, list);
    return list;
  }

  function generateCastling(pos, list) {
    var us = pos.side;
    if (inCheck(pos, us)) return;
    if (us === WHITE) {
      if ((pos.castle & WK) && !pos.board[5] && !pos.board[6] &&
          pos.board[7] === 4 && pos.board[4] === 6 &&
          !isSquareAttacked(pos, 5, BLACK) && !isSquareAttacked(pos, 6, BLACK)) {
        addMove(list, 4, 6, 0, FLAG_CASTLE, 0);
      }
      if ((pos.castle & WQ) && !pos.board[1] && !pos.board[2] && !pos.board[3] &&
          pos.board[0] === 4 && pos.board[4] === 6 &&
          !isSquareAttacked(pos, 3, BLACK) && !isSquareAttacked(pos, 2, BLACK)) {
        addMove(list, 4, 2, 0, FLAG_CASTLE, 0);
      }
    } else {
      if ((pos.castle & BK) && !pos.board[61] && !pos.board[62] &&
          pos.board[63] === 12 && pos.board[60] === 14 &&
          !isSquareAttacked(pos, 61, WHITE) && !isSquareAttacked(pos, 62, WHITE)) {
        addMove(list, 60, 62, 0, FLAG_CASTLE, 0);
      }
      if ((pos.castle & BQ) && !pos.board[57] && !pos.board[58] && !pos.board[59] &&
          pos.board[56] === 12 && pos.board[60] === 14 &&
          !isSquareAttacked(pos, 59, WHITE) && !isSquareAttacked(pos, 58, WHITE)) {
        addMove(list, 60, 58, 0, FLAG_CASTLE, 0);
      }
    }
  }

  function makeMove(pos, move) {
    var undo = {
      castle: pos.castle,
      ep: pos.ep,
      halfmove: pos.halfmove,
      hash: pos.hash,
      captured: 0,
      capSq: -1,
      kingWhite: pos.kings[WHITE],
      kingBlack: pos.kings[BLACK]
    };
    var board = pos.board;
    var piece = board[move.from];
    var us = pos.side;
    var them = us ^ 1;
    var type = typeOf(piece);
    var captured = 0;
    var hash = pos.hash;

    hash ^= zobristCastle[pos.castle];
    if (pos.ep >= 0) hash ^= zobristEp[fileOf(pos.ep)];
    hash ^= zobristPiece[piece][move.from];

    if (move.flags & FLAG_EP) {
      undo.capSq = us === WHITE ? move.to - 8 : move.to + 8;
      captured = board[undo.capSq];
      board[undo.capSq] = 0;
      hash ^= zobristPiece[captured][undo.capSq];
    } else if (board[move.to]) {
      undo.capSq = move.to;
      captured = board[move.to];
      hash ^= zobristPiece[captured][move.to];
    }
    undo.captured = captured;

    board[move.from] = 0;
    var placed = move.promo ? makePiece(us, move.promo) : piece;
    board[move.to] = placed;
    hash ^= zobristPiece[placed][move.to];

    if (type === KING) {
      pos.kings[us] = move.to;
      if (move.flags & FLAG_CASTLE) {
        if (move.to === 6) {
          board[7] = 0;
          board[5] = 4;
          hash ^= zobristPiece[4][7] ^ zobristPiece[4][5];
        } else if (move.to === 2) {
          board[0] = 0;
          board[3] = 4;
          hash ^= zobristPiece[4][0] ^ zobristPiece[4][3];
        } else if (move.to === 62) {
          board[63] = 0;
          board[61] = 12;
          hash ^= zobristPiece[12][63] ^ zobristPiece[12][61];
        } else if (move.to === 58) {
          board[56] = 0;
          board[59] = 12;
          hash ^= zobristPiece[12][56] ^ zobristPiece[12][59];
        }
      }
      pos.castle &= us === WHITE ? ~(WK | WQ) : ~(BK | BQ);
    }

    if (type === ROOK) {
      if (move.from === 0) pos.castle &= ~WQ;
      else if (move.from === 7) pos.castle &= ~WK;
      else if (move.from === 56) pos.castle &= ~BQ;
      else if (move.from === 63) pos.castle &= ~BK;
    }
    if (captured && typeOf(captured) === ROOK) {
      if (undo.capSq === 0) pos.castle &= ~WQ;
      else if (undo.capSq === 7) pos.castle &= ~WK;
      else if (undo.capSq === 56) pos.castle &= ~BQ;
      else if (undo.capSq === 63) pos.castle &= ~BK;
    }

    pos.ep = -1;
    if (move.flags & FLAG_DOUBLE) {
      pos.ep = us === WHITE ? move.from + 8 : move.from - 8;
      hash ^= zobristEp[fileOf(pos.ep)];
    }

    if (type === PAWN || captured) pos.halfmove = 0;
    else pos.halfmove++;

    if (us === BLACK) pos.fullmove++;
    pos.side = them;
    hash ^= zobristSide;
    hash ^= zobristCastle[pos.castle];
    pos.hash = hash >>> 0;
    return undo;
  }

  function unmakeMove(pos, move, undo) {
    var board = pos.board;
    var us = pos.side ^ 1;
    var piece = board[move.to];
    if (move.promo) piece = makePiece(us, PAWN);

    board[move.from] = piece;
    board[move.to] = 0;

    if (move.flags & FLAG_EP) {
      board[undo.capSq] = undo.captured;
    } else if (undo.captured) {
      board[move.to] = undo.captured;
    }

    if (move.flags & FLAG_CASTLE) {
      if (move.to === 6) {
        board[5] = 0;
        board[7] = 4;
      } else if (move.to === 2) {
        board[3] = 0;
        board[0] = 4;
      } else if (move.to === 62) {
        board[61] = 0;
        board[63] = 12;
      } else if (move.to === 58) {
        board[59] = 0;
        board[56] = 12;
      }
    }

    pos.kings[WHITE] = undo.kingWhite;
    pos.kings[BLACK] = undo.kingBlack;
    pos.castle = undo.castle;
    pos.ep = undo.ep;
    pos.halfmove = undo.halfmove;
    pos.hash = undo.hash;
    pos.side = us;
    if (us === BLACK) pos.fullmove--;
  }

  function isLegalMove(pos, move) {
    var undo = makeMove(pos, move);
    var ok = !inCheck(pos, pos.side ^ 1);
    unmakeMove(pos, move, undo);
    return ok;
  }

  function generateLegal(pos, capturesOnly) {
    var pseudo = generatePseudo(pos, capturesOnly);
    var legal = [];
    var i, undo;
    for (i = 0; i < pseudo.length; i++) {
      undo = makeMove(pos, pseudo[i]);
      if (!inCheck(pos, pos.side ^ 1)) legal.push(pseudo[i]);
      unmakeMove(pos, pseudo[i], undo);
    }
    return legal;
  }

  function moveToUci(move) {
    var uci = sqName(move.from) + sqName(move.to);
    if (move.promo === KNIGHT) uci += "n";
    else if (move.promo === BISHOP) uci += "b";
    else if (move.promo === ROOK) uci += "r";
    else if (move.promo === QUEEN) uci += "q";
    return uci;
  }

  function parseUci(pos, uci) {
    if (!uci || uci.length < 4) return null;
    var from = parseSq(uci.slice(0, 2));
    var to = parseSq(uci.slice(2, 4));
    var promoChar = uci[4] || "";
    var promo = promoChar === "n" ? KNIGHT : promoChar === "b" ? BISHOP : promoChar === "r" ? ROOK : promoChar === "q" ? QUEEN : 0;
    var moves = generateLegal(pos, false);
    var i;
    for (i = 0; i < moves.length; i++) {
      if (moves[i].from === from && moves[i].to === to && (moves[i].promo || 0) === promo) return moves[i];
    }
    if (!promo) {
      for (i = 0; i < moves.length; i++) {
        if (moves[i].from === from && moves[i].to === to && moves[i].promo === QUEEN) return moves[i];
      }
    }
    return null;
  }

  function sameMove(a, b) {
    return a && b && a.from === b.from && a.to === b.to && (a.promo || 0) === (b.promo || 0);
  }

  function findMove(pos, from, to, promo) {
    var moves = generateLegal(pos, false);
    var i;
    var fallback = null;
    for (i = 0; i < moves.length; i++) {
      if (moves[i].from === from && moves[i].to === to) {
        if ((moves[i].promo || 0) === (promo || 0)) return moves[i];
        if (!promo && moves[i].promo) fallback = moves[i];
      }
    }
    return fallback;
  }

  function needsPromotion(pos, from, to) {
    var piece = pos.board[from];
    if (!piece || typeOf(piece) !== PAWN) return false;
    var rank = rankOf(to);
    if (rank !== 0 && rank !== 7) return false;
    var moves = generateLegal(pos, false);
    var i;
    for (i = 0; i < moves.length; i++) {
      if (moves[i].from === from && moves[i].to === to && moves[i].promo) return true;
    }
    return false;
  }

  function toSan(pos, move) {
    if (move.flags & FLAG_CASTLE) {
      var castle = move.to > move.from ? "O-O" : "O-O-O";
      var undoC = makeMove(pos, move);
      if (inCheck(pos, pos.side)) castle += generateLegal(pos, false).length ? "+" : "#";
      unmakeMove(pos, move, undoC);
      return castle;
    }

    var piece = pos.board[move.from];
    var type = typeOf(piece);
    var san = "";
    if (type !== PAWN) san += " PNBRQK"[type];

    var legal = generateLegal(pos, false);
    var ambiguous = false;
    var sameFile = false;
    var sameRank = false;
    var i, other;
    if (type !== PAWN) {
      for (i = 0; i < legal.length; i++) {
        other = legal[i];
        if (other.to === move.to && other.from !== move.from && typeOf(pos.board[other.from]) === type) {
          ambiguous = true;
          if (fileOf(other.from) === fileOf(move.from)) sameFile = true;
          if (rankOf(other.from) === rankOf(move.from)) sameRank = true;
        }
      }
      if (ambiguous) {
        if (!sameFile) san += "abcdefgh"[fileOf(move.from)];
        else if (!sameRank) san += String(rankOf(move.from) + 1);
        else san += sqName(move.from);
      }
    } else if (move.flags & FLAG_CAPTURE) {
      san += "abcdefgh"[fileOf(move.from)];
    }

    if (move.flags & FLAG_CAPTURE) san += "x";
    san += sqName(move.to);
    if (move.promo) san += "=" + " PNBRQK"[move.promo];

    var undo = makeMove(pos, move);
    if (inCheck(pos, pos.side)) san += generateLegal(pos, false).length ? "+" : "#";
    unmakeMove(pos, move, undo);
    return san;
  }

  function insufficientMaterial(pos) {
    var sq, piece, type;
    var whiteBishops = [];
    var blackBishops = [];
    var whiteKnights = 0;
    var blackKnights = 0;
    var extras = 0;
    for (sq = 0; sq < 64; sq++) {
      piece = pos.board[sq];
      if (!piece) continue;
      type = typeOf(piece);
      if (type === KING) continue;
      if (type === PAWN || type === ROOK || type === QUEEN) return false;
      extras++;
      if (type === BISHOP) {
        if (colorOf(piece) === WHITE) whiteBishops.push((fileOf(sq) + rankOf(sq)) & 1);
        else blackBishops.push((fileOf(sq) + rankOf(sq)) & 1);
      } else if (type === KNIGHT) {
        if (colorOf(piece) === WHITE) whiteKnights++;
        else blackKnights++;
      }
    }
    if (extras === 0) return true;
    if (extras === 1) return true;
    if (!whiteKnights && !blackKnights && whiteBishops.length + blackBishops.length === extras) {
      var colors = whiteBishops.concat(blackBishops);
      var i;
      for (i = 1; i < colors.length; i++) if (colors[i] !== colors[0]) return false;
      return colors.length > 0;
    }
    return false;
  }

  function repetitionCount(hashes, hash) {
    var n = 0;
    var i;
    for (i = 0; i < hashes.length; i++) if (hashes[i] === hash) n++;
    return n;
  }

  function gameStatus(pos, hashes) {
    var legal = generateLegal(pos, false);
    var check = inCheck(pos, pos.side);
    if (!legal.length) {
      if (check) return { over: true, result: pos.side === WHITE ? "black" : "white", reason: "checkmate", check: true };
      return { over: true, result: "draw", reason: "stalemate", check: false };
    }
    if (insufficientMaterial(pos)) return { over: true, result: "draw", reason: "insufficient", check: check };
    if (pos.halfmove >= 100) return { over: true, result: "draw", reason: "fifty", check: check };
    if (hashes && repetitionCount(hashes, pos.hash) >= 3) {
      return { over: true, result: "draw", reason: "repetition", check: check };
    }
    return { over: false, result: null, reason: check ? "check" : "play", check: check };
  }

  function capturedMaterial(pos) {
    var start = { 1: 8, 2: 2, 3: 2, 4: 2, 5: 1, 9: 8, 10: 2, 11: 2, 12: 2, 13: 1 };
    var have = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 9: 0, 10: 0, 11: 0, 12: 0, 13: 0 };
    var sq, piece;
    for (sq = 0; sq < 64; sq++) {
      piece = pos.board[sq];
      if (have[piece] !== undefined) have[piece]++;
    }
    var whiteCaptured = [];
    var blackCaptured = [];
    var p;
    for (p = 5; p >= 1; p--) {
      while (have[p] < start[p]) {
        whiteCaptured.push(p);
        have[p]++;
      }
    }
    for (p = 13; p >= 9; p--) {
      while (have[p] < start[p]) {
        blackCaptured.push(p);
        have[p]++;
      }
    }
    var values = { 1: 1, 2: 3, 3: 3, 4: 5, 5: 9, 9: 1, 10: 3, 11: 3, 12: 5, 13: 9 };
    var whiteScore = 0;
    var blackScore = 0;
    for (sq = 0; sq < 64; sq++) {
      piece = pos.board[sq];
      if (!piece || typeOf(piece) === KING) continue;
      if (colorOf(piece) === WHITE) whiteScore += values[piece];
      else blackScore += values[piece];
    }
    return {
      byWhite: blackCaptured,
      byBlack: whiteCaptured,
      advantage: whiteScore - blackScore
    };
  }

  function perft(pos, depth) {
    if (depth === 0) return 1;
    var moves = generateLegal(pos, false);
    if (depth === 1) return moves.length;
    var nodes = 0;
    var i, undo;
    for (i = 0; i < moves.length; i++) {
      undo = makeMove(pos, moves[i]);
      nodes += perft(pos, depth - 1);
      unmakeMove(pos, moves[i], undo);
    }
    return nodes;
  }

  function gamePhase(pos) {
    var phase = 0;
    var sq, type;
    for (sq = 0; sq < 64; sq++) {
      type = typeOf(pos.board[sq] || 0);
      if (type === KNIGHT || type === BISHOP) phase += 1;
      else if (type === ROOK) phase += 2;
      else if (type === QUEEN) phase += 4;
    }
    return phase > 24 ? 24 : phase;
  }

  function evaluatePawns(pos, mg, eg) {
    var filesW = [0, 0, 0, 0, 0, 0, 0, 0];
    var filesB = [0, 0, 0, 0, 0, 0, 0, 0];
    var sq, piece, file, rank, color, i, passed, isolated, doubled;
    var wPassed = 0, bPassed = 0, wIso = 0, bIso = 0, wDbl = 0, bDbl = 0;
    for (sq = 0; sq < 64; sq++) {
      piece = pos.board[sq];
      if (!piece || typeOf(piece) !== PAWN) continue;
      file = fileOf(sq);
      if (colorOf(piece) === WHITE) filesW[file]++;
      else filesB[file]++;
    }
    for (sq = 0; sq < 64; sq++) {
      piece = pos.board[sq];
      if (!piece || typeOf(piece) !== PAWN) continue;
      color = colorOf(piece);
      file = fileOf(sq);
      rank = rankOf(sq);
      isolated = true;
      if (file > 0 && (color === WHITE ? filesW[file - 1] : filesB[file - 1])) isolated = false;
      if (file < 7 && (color === WHITE ? filesW[file + 1] : filesB[file + 1])) isolated = false;
      doubled = (color === WHITE ? filesW[file] : filesB[file]) > 1;
      passed = true;
      if (color === WHITE) {
        for (i = rank + 1; i <= 7 && passed; i++) {
          if (file > 0 && pos.board[(i << 3) + file - 1] === 9) passed = false;
          if (pos.board[(i << 3) + file] === 9) passed = false;
          if (file < 7 && pos.board[(i << 3) + file + 1] === 9) passed = false;
        }
        if (isolated) wIso++;
        if (doubled) wDbl++;
        if (passed) wPassed += 12 + rank * 8;
      } else {
        for (i = rank - 1; i >= 0 && passed; i--) {
          if (file > 0 && pos.board[(i << 3) + file - 1] === 1) passed = false;
          if (pos.board[(i << 3) + file] === 1) passed = false;
          if (file < 7 && pos.board[(i << 3) + file + 1] === 1) passed = false;
        }
        if (isolated) bIso++;
        if (doubled) bDbl++;
        if (passed) bPassed += 12 + (7 - rank) * 8;
      }
    }
    mg[WHITE] += wPassed - wIso * 12 - wDbl * 8;
    eg[WHITE] += wPassed * 2 - wIso * 16 - wDbl * 12;
    mg[BLACK] += bPassed - bIso * 12 - bDbl * 8;
    eg[BLACK] += bPassed * 2 - bIso * 16 - bDbl * 12;
  }

  function kingSafety(pos, color) {
    var king = pos.kings[color];
    var file = fileOf(king);
    var rank = rankOf(king);
    var them = color ^ 1;
    var shield = 0;
    var attacks = 0;
    var f, r, sq, df;
    var pawn = makePiece(color, PAWN);
    var dir = color === WHITE ? 1 : -1;
    for (df = -1; df <= 1; df++) {
      f = file + df;
      if (f < 0 || f > 7) continue;
      r = rank + dir;
      if (r >= 0 && r <= 7 && pos.board[(r << 3) + f] === pawn) shield += 12;
      r = rank + dir * 2;
      if (r >= 0 && r <= 7 && pos.board[(r << 3) + f] === pawn) shield += 6;
    }
    for (df = -1; df <= 1; df++) {
      f = file + df;
      if (f < 0 || f > 7) continue;
      for (r = 0; r < 8; r++) {
        sq = (r << 3) + f;
        if (isSquareAttacked(pos, sq, them) && (Math.abs(r - rank) <= 1)) attacks++;
      }
    }
    return shield - attacks * 4;
  }

  function mobilityScore(pos, color) {
    var score = 0;
    var sq, piece, type, file, rank, i, to, f, r, dir, captured;
    var board = pos.board;
    for (sq = 0; sq < 64; sq++) {
      piece = board[sq];
      if (!piece || colorOf(piece) !== color) continue;
      type = typeOf(piece);
      file = fileOf(sq);
      rank = rankOf(sq);
      if (type === KNIGHT) {
        for (i = 0; i < 8; i++) {
          to = onBoardDelta(sq, KNIGHT_D[i]);
          if (to >= 0 && (!board[to] || colorOf(board[to]) !== color)) score += 4;
        }
      } else if (type === BISHOP || type === ROOK || type === QUEEN) {
        var dirs = type === BISHOP ? BISHOP_D : type === ROOK ? ROOK_D : KING_D;
        var n = type === QUEEN ? 8 : 4;
        var weight = type === QUEEN ? 2 : type === ROOK ? 3 : 4;
        for (i = 0; i < n; i++) {
          dir = dirs[i];
          f = file;
          r = rank;
          while (true) {
            if (dir === -9 || dir === 7 || dir === -1) f--;
            else if (dir === -7 || dir === 9 || dir === 1) f++;
            if (dir === -9 || dir === -8 || dir === -7) r--;
            else if (dir === 7 || dir === 8 || dir === 9) r++;
            if (f < 0 || f > 7 || r < 0 || r > 7) break;
            to = (r << 3) + f;
            captured = board[to];
            if (!captured) score += weight;
            else {
              if (colorOf(captured) !== color) score += weight;
              break;
            }
          }
        }
      }
    }
    return score;
  }

  function evaluate(pos) {
    var mg = [0, 0];
    var eg = [0, 0];
    var sq, piece, color, type, idx;
    var bishops = [0, 0];
    for (sq = 0; sq < 64; sq++) {
      piece = pos.board[sq];
      if (!piece) continue;
      color = colorOf(piece);
      type = typeOf(piece);
      idx = pstIndex(color, sq);
      mg[color] += MG_VALUE[type] + MG_PST[type][idx];
      eg[color] += EG_VALUE[type] + EG_PST[type][idx];
      if (type === BISHOP) bishops[color]++;
    }
    if (bishops[WHITE] >= 2) {
      mg[WHITE] += 28;
      eg[WHITE] += 42;
    }
    if (bishops[BLACK] >= 2) {
      mg[BLACK] += 28;
      eg[BLACK] += 42;
    }
    evaluatePawns(pos, mg, eg);
    mg[WHITE] += kingSafety(pos, WHITE);
    mg[BLACK] += kingSafety(pos, BLACK);
    mg[WHITE] += mobilityScore(pos, WHITE);
    mg[BLACK] += mobilityScore(pos, BLACK);
    eg[WHITE] += mobilityScore(pos, WHITE) >> 1;
    eg[BLACK] += mobilityScore(pos, BLACK) >> 1;

    var phase = gamePhase(pos);
    var mgScore = mg[WHITE] - mg[BLACK];
    var egScore = eg[WHITE] - eg[BLACK];
    var score = ((mgScore * phase) + (egScore * (24 - phase))) / 24;
    return pos.side === WHITE ? score : -score;
  }

  function mvvLva(move) {
    if (!(move.flags & FLAG_CAPTURE) && !move.promo) return 0;
    var victim = move.captured ? typeOf(move.captured) : 0;
    var attacker = 1;
    return victim * 16 - attacker + (move.promo ? 20 + move.promo : 0);
  }

  function scoreMove(pos, move, ply, ttMove) {
    if (ttMove && sameMove(move, ttMove)) return 1000000;
    if (move.flags & FLAG_CAPTURE) return 800000 + mvvLva(move) * 16 + typeOf(move.captured || 1);
    if (move.promo) return 790000 + move.promo;
    var k0 = killers[ply] && killers[ply][0];
    var k1 = killers[ply] && killers[ply][1];
    if (k0 && sameMove(move, k0)) return 700000;
    if (k1 && sameMove(move, k1)) return 690000;
    var piece = pos.board[move.from];
    return history[piece] ? history[piece][move.to] : 0;
  }

  function orderMoves(pos, moves, ply, ttMove) {
    var i;
    for (i = 0; i < moves.length; i++) moves[i]._s = scoreMove(pos, moves[i], ply, ttMove);
    moves.sort(function (a, b) { return b._s - a._s; });
    return moves;
  }

  function now() {
    return Date.now();
  }

  function timeUp() {
    if ((searchNodes & 2047) === 0 && now() >= searchDeadline) searchStop = true;
    return searchStop;
  }

  function ttProbe(hash) {
    var entry = tt[hash & TT_MASK];
    if (entry && entry.hash === hash) return entry;
    return null;
  }

  function ttStore(hash, depth, score, flag, move, ply) {
    if (score > MATE - MAX_PLY) score += ply;
    else if (score < -MATE + MAX_PLY) score -= ply;
    var idx = hash & TT_MASK;
    var prev = tt[idx];
    if (prev && prev.hash === hash && prev.depth > depth && flag !== 0) return;
    tt[idx] = { hash: hash, depth: depth, score: score, flag: flag, move: move };
  }

  function ttScore(entry, ply) {
    var score = entry.score;
    if (score > MATE - MAX_PLY) score -= ply;
    else if (score < -MATE + MAX_PLY) score += ply;
    return score;
  }

  function resetSearchTables() {
    var i;
    killers = [];
    history = [];
    for (i = 0; i < MAX_PLY; i++) killers[i] = [null, null];
    for (i = 0; i < 16; i++) history[i] = new Int32Array(64);
  }

  function qsearch(pos, alpha, beta, ply) {
    searchNodes++;
    if (timeUp()) return 0;
    if (ply >= MAX_PLY - 1) return evaluate(pos);

    var inCheckNow = inCheck(pos, pos.side);
    var stand = -INF;
    if (!inCheckNow) {
      stand = evaluate(pos);
      if (stand >= beta) return stand;
      if (stand > alpha) alpha = stand;
    }

    var moves = inCheckNow ? generateLegal(pos, false) : generateLegal(pos, true);
    if (inCheckNow && !moves.length) return -MATE + ply;
    orderMoves(pos, moves, ply, null);

    var i, undo, score;
    for (i = 0; i < moves.length; i++) {
      if (!inCheckNow && (moves[i].flags & FLAG_CAPTURE) && moves[i].captured) {
        var seeGuess = MG_VALUE[typeOf(moves[i].captured)] + stand + 180;
        if (seeGuess < alpha && !moves[i].promo) continue;
      }
      undo = makeMove(pos, moves[i]);
      score = -qsearch(pos, -beta, -alpha, ply + 1);
      unmakeMove(pos, moves[i], undo);
      if (searchStop) return 0;
      if (score >= beta) return score;
      if (score > alpha) alpha = score;
    }
    return alpha;
  }

  function hasNonPawnMaterial(pos, color) {
    var sq, piece;
    for (sq = 0; sq < 64; sq++) {
      piece = pos.board[sq];
      if (piece && colorOf(piece) === color) {
        var t = typeOf(piece);
        if (t !== PAWN && t !== KING) return true;
      }
    }
    return false;
  }

  function search(pos, depth, alpha, beta, ply, allowNull) {
    searchNodes++;
    if (timeUp()) return 0;
    if (ply > 0 && pos.halfmove >= 100) return 0;
    if (ply >= MAX_PLY - 1) return evaluate(pos);

    var inCheckNow = inCheck(pos, pos.side);
    if (inCheckNow) depth++;
    if (depth <= 0) return qsearch(pos, alpha, beta, ply);

    var alphaOrig = alpha;
    var entry = ttProbe(pos.hash);
    var ttMove = entry ? entry.move : null;
    if (entry && entry.depth >= depth && ply > 0) {
      var tscore = ttScore(entry, ply);
      if (entry.flag === 0) return tscore;
      if (entry.flag === 1 && tscore <= alpha) return tscore;
      if (entry.flag === 2 && tscore >= beta) return tscore;
    }

    if (allowNull && !inCheckNow && depth >= 3 && hasNonPawnMaterial(pos, pos.side) && evaluate(pos) >= beta) {
      var epSave = pos.ep;
      var hashSave = pos.hash;
      if (pos.ep >= 0) pos.hash ^= zobristEp[fileOf(pos.ep)];
      pos.ep = -1;
      pos.side ^= 1;
      pos.hash ^= zobristSide;
      var R = depth > 6 ? 3 : 2;
      var nullScore = -search(pos, depth - 1 - R, -beta, -beta + 1, ply + 1, false);
      pos.side ^= 1;
      pos.ep = epSave;
      pos.hash = hashSave;
      if (searchStop) return 0;
      if (nullScore >= beta) return nullScore;
    }

    var moves = generateLegal(pos, false);
    if (!moves.length) return inCheckNow ? -MATE + ply : 0;
    orderMoves(pos, moves, ply, ttMove);

    var best = -INF;
    var bestMove = moves[0];
    var i, undo, score, newDepth, reduced;
    for (i = 0; i < moves.length; i++) {
      undo = makeMove(pos, moves[i]);
      newDepth = depth - 1;
      reduced = false;
      if (i >= 4 && depth >= 3 && !(moves[i].flags & FLAG_CAPTURE) && !moves[i].promo && !inCheckNow && !inCheck(pos, pos.side)) {
        score = -search(pos, newDepth - 1, -alpha - 1, -alpha, ply + 1, true);
        reduced = true;
      } else {
        score = alpha + 1;
      }
      if (!reduced || score > alpha) {
        if (i === 0) score = -search(pos, newDepth, -beta, -alpha, ply + 1, true);
        else {
          score = -search(pos, newDepth, -alpha - 1, -alpha, ply + 1, true);
          if (score > alpha && score < beta) score = -search(pos, newDepth, -beta, -alpha, ply + 1, true);
        }
      }
      unmakeMove(pos, moves[i], undo);
      if (searchStop) return 0;
      if (score > best) {
        best = score;
        bestMove = moves[i];
      }
      if (score > alpha) alpha = score;
      if (alpha >= beta) {
        if (!(moves[i].flags & FLAG_CAPTURE)) {
          if (!killers[ply][0] || !sameMove(killers[ply][0], moves[i])) {
            killers[ply][1] = killers[ply][0];
            killers[ply][0] = moves[i];
          }
          var pc = pos.board[moves[i].from];
          history[pc][moves[i].to] += depth * depth;
        }
        ttStore(pos.hash, depth, best, 2, bestMove, ply);
        return best;
      }
    }
    var flag = best > alphaOrig ? 0 : 1;
    ttStore(pos.hash, depth, best, flag, bestMove, ply);
    return best;
  }

  function searchRoot(pos, depth, alpha, beta) {
    var moves = generateLegal(pos, false);
    if (!moves.length) return { score: inCheck(pos, pos.side) ? -MATE : 0, move: null };
    var entry = ttProbe(pos.hash);
    orderMoves(pos, moves, 0, entry ? entry.move : null);
    var best = -INF;
    var bestMove = moves[0];
    var i, undo, score;
    for (i = 0; i < moves.length; i++) {
      undo = makeMove(pos, moves[i]);
      if (i === 0) score = -search(pos, depth - 1, -beta, -alpha, 1, true);
      else {
        score = -search(pos, depth - 1, -alpha - 1, -alpha, 1, true);
        if (score > alpha && score < beta) score = -search(pos, depth - 1, -beta, -alpha, 1, true);
      }
      unmakeMove(pos, moves[i], undo);
      if (searchStop) break;
      if (score > best) {
        best = score;
        bestMove = moves[i];
      }
      if (score > alpha) alpha = score;
      if (alpha >= beta) break;
    }
    if (!searchStop) ttStore(pos.hash, depth, best, best > alpha ? 0 : 1, bestMove, 0);
    return { score: best, move: bestMove };
  }

  function bookKey(history) {
    return (history || []).join(" ");
  }

  function pickBookMove(pos, history) {
    var options = BOOK[bookKey(history)];
    if (!options || !options.length) return null;
    var legal = [];
    var i, mv;
    for (i = 0; i < options.length; i++) {
      mv = parseUci(pos, options[i]);
      if (mv) legal.push(mv);
    }
    if (!legal.length) return null;
    return legal[(Math.random() * legal.length) | 0];
  }

  function difficultySettings(level) {
    if (level === "medium" || level === "sredni" || level === "Średni") {
      return { maxDepth: 4, timeMs: 280, randomSlack: 45, useBook: true };
    }
    if (level === "hard" || level === "trudny" || level === "Trudny") {
      return { maxDepth: 7, timeMs: 850, randomSlack: 12, useBook: true };
    }
    return { maxDepth: 12, timeMs: 1800, randomSlack: 0, useBook: true };
  }

  function think(pos, options) {
    options = options || {};
    var settings = difficultySettings(options.difficulty || "expert");
    var historyMoves = options.history || [];
    var legal = generateLegal(pos, false);
    if (!legal.length) {
      return { uci: null, san: null, score: 0, depth: 0, nodes: 0, timeMs: 0, book: false };
    }

    if (settings.useBook) {
      var bookMove = pickBookMove(pos, historyMoves);
      if (bookMove) {
        return {
          uci: moveToUci(bookMove),
          san: toSan(pos, bookMove),
          score: 0,
          depth: 0,
          nodes: 0,
          timeMs: 0,
          book: true
        };
      }
    }

    resetSearchTables();
    searchNodes = 0;
    searchStop = false;
    searchStart = now();
    searchDeadline = searchStart + (options.timeMs || settings.timeMs);

    var bestMove = legal[0];
    var bestScore = 0;
    var reached = 0;
    var depth, result, window, alpha, beta;
    for (depth = 1; depth <= settings.maxDepth; depth++) {
      window = 40;
      alpha = bestScore - window;
      beta = bestScore + window;
      if (depth === 1) {
        alpha = -INF;
        beta = INF;
      }
      result = searchRoot(pos, depth, alpha, beta);
      if (!searchStop && (result.score <= alpha || result.score >= beta)) {
        result = searchRoot(pos, depth, -INF, INF);
      }
      if (searchStop && depth > 1) break;
      if (result.move) {
        bestMove = result.move;
        bestScore = result.score;
        reached = depth;
      }
      if (bestScore > MATE - 64 || bestScore < -MATE + 64) break;
      if (now() >= searchDeadline) break;
    }

    if (settings.randomSlack > 0 && legal.length > 1 && Math.abs(bestScore) < MATE - 100) {
      var scored = [];
      var i, undo, sc;
      for (i = 0; i < legal.length; i++) {
        undo = makeMove(pos, legal[i]);
        sc = -evaluate(pos);
        unmakeMove(pos, legal[i], undo);
        scored.push({ move: legal[i], score: sc });
      }
      scored.sort(function (a, b) { return b.score - a.score; });
      var pool = scored.filter(function (item) { return item.score >= scored[0].score - settings.randomSlack; });
      if (pool.length) bestMove = pool[(Math.random() * Math.min(pool.length, 3)) | 0].move;
    }

    return {
      uci: moveToUci(bestMove),
      san: toSan(pos, bestMove),
      score: bestScore,
      depth: reached,
      nodes: searchNodes,
      timeMs: now() - searchStart,
      book: false
    };
  }

  function buildBook() {
    var lines = [
      ["e2e4", "c7c5", "g1f3", "d7d6", "d2d4", "c5d4", "f3d4", "g8f6", "b1c3", "a7a6"],
      ["e2e4", "c7c5", "g1f3", "b8c6", "d2d4", "c5d4", "f3d4", "g8f6", "b1c3", "d7d6"],
      ["e2e4", "c7c5", "g1f3", "e7e6", "d2d4", "c5d4", "f3d4", "a7a6", "b1c3", "b7b5"],
      ["e2e4", "c7c5", "b1c3", "b8c6", "g2g3", "g7g6", "f1g2", "f8g7"],
      ["e2e4", "e7e5", "g1f3", "b8c6", "f1b5", "a7a6", "b5a4", "g8f6", "e1g1", "f8e7"],
      ["e2e4", "e7e5", "g1f3", "b8c6", "f1b5", "g8f6", "e1g1", "f6e4", "d2d4", "e4d6"],
      ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "f8c5", "c2c3", "g8f6", "d2d4", "e5d4"],
      ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "g8f6", "d2d3", "f8c5", "c2c3", "d7d6"],
      ["e2e4", "e7e5", "g1f3", "g8f6", "f3e5", "d7d6", "e5f3", "f6e4", "d2d4", "d6d5"],
      ["e2e4", "e7e6", "d2d4", "d7d5", "b1c3", "g8f6", "c1g5", "f8e7", "e4e5", "f6d7"],
      ["e2e4", "e7e6", "d2d4", "d7d5", "b1d2", "g8f6", "e4e5", "f6d7", "f1d3", "c7c5"],
      ["e2e4", "c7c6", "d2d4", "d7d5", "b1c3", "d5e4", "c3e4", "c8f5", "e4g3", "f5g6"],
      ["e2e4", "c7c6", "d2d4", "d7d5", "e4e5", "c8f5", "g1f3", "e7e6", "f1e2", "c6c5"],
      ["e2e4", "d7d6", "d2d4", "g8f6", "b1c3", "g7g6", "c1e3", "f8g7"],
      ["d2d4", "d7d5", "c2c4", "e7e6", "b1c3", "g8f6", "c1g5", "f8e7", "e2e3", "e8g8"],
      ["d2d4", "d7d5", "c2c4", "c7c6", "g1f3", "g8f6", "b1c3", "e7e6", "e2e3", "b8d7"],
      ["d2d4", "d7d5", "c2c4", "d5c4", "g1f3", "g8f6", "e2e3", "e7e6", "f1c4", "c7c5"],
      ["d2d4", "d7d5", "c1f4", "g8f6", "e2e3", "e7e6", "g1f3", "f8d6", "f4g3", "e8g8"],
      ["d2d4", "d7d5", "c1f4", "c7c5", "e2e3", "b8c6", "c2c3", "g8f6", "b1d2", "c8f5"],
      ["d2d4", "g8f6", "c2c4", "g7g6", "b1c3", "f8g7", "e2e4", "d7d6", "g1f3", "e8g8"],
      ["d2d4", "g8f6", "c2c4", "e7e6", "b1c3", "f8b4", "e2e3", "e8g8", "f1d3", "d7d5"],
      ["d2d4", "g8f6", "c2c4", "e7e6", "g1f3", "b7b6", "g2g3", "c8b7", "f1g2", "f8e7"],
      ["d2d4", "g8f6", "g1f3", "e7e6", "c1f4", "d7d5", "e2e3", "f8d6", "f4g3", "e8g8"],
      ["c2c4", "e7e5", "b1c3", "g8f6", "g1f3", "b8c6", "g2g3", "f8b4"],
      ["c2c4", "c7c5", "g1f3", "g8f6", "b1c3", "b8c6", "g2g3", "g7g6"],
      ["g1f3", "d7d5", "d2d4", "g8f6", "c2c4", "e7e6", "b1c3", "f8e7"],
      ["g1f3", "g8f6", "c2c4", "g7g6", "b1c3", "f8g7", "e2e4", "d7d6"]
    ];
    var book = {};
    var i, j, key, move, prefix;
    for (i = 0; i < lines.length; i++) {
      prefix = [];
      for (j = 0; j < lines[i].length; j++) {
        key = prefix.join(" ");
        move = lines[i][j];
        if (!book[key]) book[key] = [];
        if (book[key].indexOf(move) < 0) book[key].push(move);
        prefix.push(move);
      }
    }
    return book;
  }

  function applyUci(pos, uci) {
    var move = parseUci(pos, uci);
    if (!move) return null;
    makeMove(pos, move);
    return move;
  }

  var api = {
    WHITE: WHITE,
    BLACK: BLACK,
    PAWN: PAWN,
    KNIGHT: KNIGHT,
    BISHOP: BISHOP,
    ROOK: ROOK,
    QUEEN: QUEEN,
    KING: KING,
    START_FEN: START_FEN,
    startPosition: startPosition,
    loadFen: loadFen,
    toFen: toFen,
    clonePosition: clonePosition,
    generateLegal: generateLegal,
    makeMove: makeMove,
    unmakeMove: unmakeMove,
    inCheck: inCheck,
    isSquareAttacked: isSquareAttacked,
    gameStatus: gameStatus,
    insufficientMaterial: insufficientMaterial,
    capturedMaterial: capturedMaterial,
    toSan: toSan,
    moveToUci: moveToUci,
    parseUci: parseUci,
    findMove: findMove,
    needsPromotion: needsPromotion,
    applyUci: applyUci,
    perft: perft,
    evaluate: evaluate,
    think: think,
    sqName: sqName,
    parseSq: parseSq,
    colorOf: colorOf,
    typeOf: typeOf,
    pieceChar: function (piece) { return PIECE_CHAR[piece] || ""; }
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  var isWorker = typeof WorkerGlobalScope !== "undefined" && typeof self !== "undefined" && self instanceof WorkerGlobalScope;
  if (isWorker) {
    self.onmessage = function (event) {
      var msg = event.data || {};
      if (msg.cmd !== "go") return;
      try {
        var pos = loadFen(msg.fen || START_FEN);
        var result = think(pos, {
          difficulty: msg.difficulty || "expert",
          history: msg.history || [],
          timeMs: msg.timeMs
        });
        result.id = msg.id;
        result.ok = true;
        self.postMessage(result);
      } catch (err) {
        self.postMessage({ id: msg.id, ok: false, error: String(err && err.message ? err.message : err) });
      }
    };
  } else if (root) {
    root.ChessEngine = api;
  }
})(typeof self !== "undefined" ? self : typeof global !== "undefined" ? global : this);
