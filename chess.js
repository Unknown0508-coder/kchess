var GLYPHS = {
  'P':'\u2659','R':'\u2656','N':'\u2658','B':'\u2657','Q':'\u2655','K':'\u2654',
  'p':'\u265F','r':'\u265C','n':'\u265E','b':'\u265D','q':'\u265B','k':'\u265A'
};
var VALS = { 'p':100, 'n':320, 'b':330, 'r':500, 'q':900, 'k':20000 };
var board = new Array();
var cells = new Array();
var turn = 'w';
var selected = null;
var legalTargets = new Array();
var gameOver = false;

function isUpper(c) { return c >= 'A' && c <= 'Z'; }
function pieceColor(p) { return p === '.' ? null : (isUpper(p) ? 'w' : 'b'); }

function buildGrid() {
  var wrap = document.getElementById('board');
  wrap.innerHTML = '';
  cells = new Array();
  for (var r = 0; r < 8; r++) {
    var rowDiv = document.createElement('div');
    rowDiv.className = 'row';
    var rowCells = new Array();
    for (var c = 0; c < 8; c++) {
      var cell = document.createElement('div');
      cell.className = 'cell ' + (((r + c) % 2 === 0) ? 'light' : 'dark');
      cell.onclick = (function(rr, cc) {
        return function() { onCell(rr, cc); };
      })(r, c);
      rowDiv.appendChild(cell);
      rowCells.push(cell);
    }
    wrap.appendChild(rowDiv);
    cells.push(rowCells);
  }
}

function resetGame() {
  board = [
    ['r','n','b','q','k','b','n','r'],
    ['p','p','p','p','p','p','p','p'],
    ['.','.','.','.','.','.','.','.'],
    ['.','.','.','.','.','.','.','.'],
    ['.','.','.','.','.','.','.','.'],
    ['.','.','.','.','.','.','.','.'],
    ['P','P','P','P','P','P','P','P'],
    ['R','N','B','Q','K','B','N','R']
  ];
  turn = 'w';
  selected = null;
  legalTargets = new Array();
  gameOver = false;
  setStatus("White's Turn");
  render();
}

function setStatus(msg) {
  document.getElementById('status').innerHTML = msg;
}

function render() {
  for (var r = 0; r < 8; r++) {
    for (var c = 0; c < 8; c++) {
      var cls = 'cell ' + (((r + c) % 2 === 0) ? 'light' : 'dark');
      if (selected && selected.r === r && selected.c === c) cls += ' sel';
      var isHint = false;
      for (var i = 0; i < legalTargets.length; i++) {
        var tItem = legalTargets[i];
        if (tItem.tr === r && tItem.tc === c) { isHint = true; break; }
      }
      if (isHint) cls += ' hint';
      var cell = cells[r][c];
      cell.className = cls;
      var p = board[r][c];
      cell.innerHTML = (p !== '.') ? GLYPHS[p] : (isHint ? '&bull;' : '&nbsp;');
    }
  }
}

function inBounds(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }

function cloneBoard(b) {
  var nb = new Array();
  for (var r = 0; r < 8; r++) nb.push(b[r].slice(0));
  return nb;
}

function getPseudoMoves(b, side) {
  var moves = new Array();
  for (var r = 0; r < 8; r++) {
    for (var c = 0; c < 8; c++) {
      var p = b[r][c];
      if (pieceColor(p) !== side) continue;
      var t = p.toLowerCase();
      if (t === 'p') {
        var dir = (side === 'w') ? -1 : 1;
        var startRow = (side === 'w') ? 6 : 1;
        if (inBounds(r + dir, c) && b[r + dir][c] === '.') {
          moves.push({fr:r, fc:c, tr:r+dir, tc:c});
          if (r === startRow && b[r + 2*dir][c] === '.') {
            moves.push({fr:r, fc:c, tr:r+2*dir, tc:c});
          }
        }
        var dc = [-1, 1];
        for (var i = 0; i < 2; i++) {
          var nr = r + dir, nc = c + dc[i];
          if (inBounds(nr, nc) && b[nr][nc] !== '.' && pieceColor(b[nr][nc]) !== side) {
            moves.push({fr:r, fc:c, tr:nr, tc:nc});
          }
        }
      } else if (t === 'n') {
        var jumps = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
        for (var j = 0; j < jumps.length; j++) {
          var jmp = jumps[j];
          var nr = r + jmp[0], nc = c + jmp[1];
          if (inBounds(nr, nc) && pieceColor(b[nr][nc]) !== side) moves.push({fr:r, fc:c, tr:nr, tc:nc});
        }
      } else if (t === 'k') {
        for (var dr = -1; dr <= 1; dr++) {
          for (var dc2 = -1; dc2 <= 1; dc2++) {
            if (dr === 0 && dc2 === 0) continue;
            var nr = r + dr, nc = c + dc2;
            if (inBounds(nr, nc) && pieceColor(b[nr][nc]) !== side) moves.push({fr:r, fc:c, tr:nr, tc:nc});
          }
        }
      } else {
        var dirs = new Array();
        if (t === 'r' || t === 'q') dirs = dirs.concat([[-1,0],[1,0],[0,-1],[0,1]]);
        if (t === 'b' || t === 'q') dirs = dirs.concat([[-1,-1],[-1,1],[1,-1],[1,1]]);
        for (var d = 0; d < dirs.length; d++) {
          var dirVec = dirs[d];
          var nr = r + dirVec[0], nc = c + dirVec[1];
          while (inBounds(nr, nc)) {
            if (b[nr][nc] === '.') {
              moves.push({fr:r, fc:c, tr:nr, tc:nc});
            } else {
              if (pieceColor(b[nr][nc]) !== side) moves.push({fr:r, fc:c, tr:nr, tc:nc});
              break;
            }
            nr += dirVec[0]; nc += dirVec[1];
          }
        }
      }
    }
  }
  return moves;
}

function applyMove(b, m) {
  var nb = cloneBoard(b);
  var p = nb[m.fr][m.fc];
  nb[m.fr][m.fc] = '.';
  if (p === 'P' && m.tr === 0) p = 'Q';
  if (p === 'p' && m.tr === 7) p = 'q';
  nb[m.tr][m.tc] = p;
  return nb;
}

function isKingInCheck(b, side) {
  var kingChar = (side === 'w') ? 'K' : 'k';
  var kr = -1, kc = -1;
  for (var r = 0; r < 8; r++) {
    for (var c = 0; c < 8; c++) {
      if (b[r][c] === kingChar) { kr = r; kc = c; break; }
    }
  }
  var opp = (side === 'w') ? 'b' : 'w';
  var oppMoves = getPseudoMoves(b, opp);
  for (var i = 0; i < oppMoves.length; i++) {
    var om = oppMoves[i];
    if (om.tr === kr && om.tc === kc) return true;
  }
  return false;
}

function getLegalMoves(b, side) {
  var pseudo = getPseudoMoves(b, side);
  var legal = new Array();
  for (var i = 0; i < pseudo.length; i++) {
    var pm = pseudo[i];
    var nb = applyMove(b, pm);
    if (!isKingInCheck(nb, side)) legal.push(pm);
  }
  return legal;
}

function evaluate(b) {
  var score = 0;
  for (var r = 0; r < 8; r++) {
    for (var c = 0; c < 8; c++) {
      var p = b[r][c];
      if (p === '.') continue;
      var v = VALS[p.toLowerCase()];
      var centerBonus = (3.5 - Math.abs(3.5 - r)) + (3.5 - Math.abs(3.5 - c));
      if (isUpper(p)) score -= (v + centerBonus * 4);
      else score += (v + centerBonus * 4);
    }
  }
  return score;
}

function minimax(b, depth, alpha, beta, maxing) {
  var side = maxing ? 'b' : 'w';
  var moves = getLegalMoves(b, side);
  if (depth === 0 || moves.length === 0) {
    if (moves.length === 0) {
      if (isKingInCheck(b, side)) return maxing ? -99999 : 99999;
      return 0;
    }
    return evaluate(b);
  }
  if (maxing) {
    var maxEval = -999999;
    for (var i = 0; i < moves.length; i++) {
      var ev = minimax(applyMove(b, moves[i]), depth - 1, alpha, beta, false);
      if (ev > maxEval) maxEval = ev;
      if (ev > alpha) alpha = ev;
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    var minEval = 999999;
    for (var j = 0; j < moves.length; j++) {
      var ev2 = minimax(applyMove(b, moves[j]), depth - 1, alpha, beta, true);
      if (ev2 < minEval) minEval = ev2;
      if (ev2 < beta) beta = ev2;
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

function makeBotMove() {
  if (gameOver) return;
  var depth = parseInt(document.getElementById('mode').value, 10);
  var moves = getLegalMoves(board, 'b');
  if (moves.length === 0) return;

  var chosen = moves[0];
  if (depth === 1 && Math.random() < 0.45) {
    chosen = moves[Math.floor(Math.random() * moves.length)];
  } else {
    var bestScore = -999999;
    for (var i = 0; i < moves.length; i++) {
      var score = minimax(applyMove(board, moves[i]), depth - 1, -999999, 999999, false);
      score += (Math.random() * 6 - 3);
      if (score > bestScore) { bestScore = score; chosen = moves[i]; }
    }
  }
  board = applyMove(board, chosen);
  turn = 'w';
  checkGameState();
  render();
}

function checkGameState() {
  var moves = getLegalMoves(board, turn);
  var inCheck = isKingInCheck(board, turn);
  var name = (turn === 'w') ? 'White' : 'Black';
  if (moves.length === 0) {
    gameOver = true;
    if (inCheck) setStatus('Checkmate! ' + (turn === 'w' ? 'Black' : 'White') + ' wins!');
    else setStatus('Stalemate! Draw.');
  } else if (inCheck) {
    setStatus(name + ' is in Check!');
  } else {
    setStatus(name + "'s Turn");
  }
}

function onCell(r, c) {
  if (gameOver) return;
  var mode = parseInt(document.getElementById('mode').value, 10);
  if (mode > 0 && turn === 'b') return;

  for (var i = 0; i < legalTargets.length; i++) {
    var move = legalTargets[i];
    if (move.tr === r && move.tc === c) {
      board = applyMove(board, move);
      selected = null;
      legalTargets = new Array();
      turn = (turn === 'w') ? 'b' : 'w';
      checkGameState();
      render();
      if (!gameOver && mode > 0 && turn === 'b') {
        setStatus('Bot thinking...');
        setTimeout(makeBotMove, 150);
      }
      return;
    }
  }

  if (pieceColor(board[r][c]) === turn) {
    selected = {r: r, c: c};
    var all = getLegalMoves(board, turn);
    legalTargets = new Array();
    for (var j = 0; j < all.length; j++) {
      var cand = all[j];
      if (cand.fr === r && cand.fc === c) legalTargets.push(cand);
    }
  } else {
    selected = null;
    legalTargets = new Array();
  }
  render();
}

buildGrid();
resetGame();
