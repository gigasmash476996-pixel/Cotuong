const PIECE_VALUES = {
  P: 10, p: 10,
  A: 20, a: 20,
  E: 20, e: 20,
  H: 40, h: 40,
  C: 45, c: 45,
  R: 90, r: 90,
  K: 10000, k: 10000
};

export class EngineAI {
  constructor(game, isSmart) {
    this.game = game;
    this.isSmart = isSmart;
    this.nodesEvaluated = 0;
  }

  evaluatePoor() {
    let score = 0;
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        const p = this.game.board[r][c];
        if (!p) continue;
        const val = PIECE_VALUES[p.toUpperCase()];
        if (p >= 'A' && p <= 'Z') {
          score += val;
        } else {
          score -= val;
        }
      }
    }
    // Thêm yếu tố nhiễu random để Model 1 đôi lúc đi những nước ngớ ngẩn ngẫu nhiên thay vì tính toán chặt chẽ
    score += (Math.random() * 4 - 2);
    
    return this.game.turn === 'r' ? score : -score;
  }

  evaluateSmart() {
    let score = 0;
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        const p = this.game.board[r][c];
        if (!p) continue;
        
        let val = PIECE_VALUES[p.toUpperCase()];
        const type = p.toUpperCase();
        
        if (type === 'P') {
          if (p === 'P') { // Tốt Đỏ
             if (r <= 4) val += 10; // Qua sông
             if (r <= 3 && c >= 3 && c <= 5) val += 15; // Ép cung
          } else { // Tốt Đen
             if (r >= 5) val += 10;
             if (r >= 6 && c >= 3 && c <= 5) val += 15;
          }
        }
        else if (type === 'H') { // Mã
           if (r > 2 && r < 7 && c > 1 && c < 7) val += 5; // Chiếm trung tâm
        }
        else if (type === 'C') { // Pháo
           if (c === 4) val += 5; // Pháo đầu
           if ((p === 'C' && r > 5) || (p === 'c' && r < 4)) val += 3; // Pháo thủ
        }
        else if (type === 'K') { // Tướng an toàn
           if (p === 'K' && r === 9 && c === 4) val += 5;
           if (p === 'k' && r === 0 && c === 4) val += 5;
        }

        if (p >= 'A' && p <= 'Z') {
          score += val;
        } else {
          score -= val;
        }
      }
    }
    return this.game.turn === 'r' ? score : -score;
  }

  minimax(depth, alpha, beta, isMaximizing) {
    this.nodesEvaluated++;
    
    // Nếu hết game (bị ăn tướng)
    const myKing = this.game.findKing(this.game.turn);
    if (!myKing) return -10000 + (4 - depth); // Trừ đi depth để ưu tiên chiếu bí nhanh hơn

    if (depth === 0) {
      return this.isSmart ? this.evaluateSmart() : this.evaluatePoor();
    }

    const moves = this.game.getLegalMoves(this.game.turn);
    if (moves.length === 0) {
      return isMaximizing ? -10000 + (4 - depth) : 10000 - (4 - depth);
    }

    // Sắp xếp nước đi (Move Ordering) cho bản Smart để cắt tỉa Alpha Beta tốt hơn
    if (this.isSmart) {
      moves.sort((a, b) => {
        let scoreA = a.captured ? PIECE_VALUES[a.captured.toUpperCase()] : 0;
        let scoreB = b.captured ? PIECE_VALUES[b.captured.toUpperCase()] : 0;
        return scoreB - scoreA;
      });
    }

    if (isMaximizing) {
      let maxEval = -Infinity;
      for (const move of moves) {
        this.game.makeMove(move);
        const ev = this.minimax(depth - 1, alpha, beta, false);
        this.game.undoMove(move);
        maxEval = Math.max(maxEval, ev);
        alpha = Math.max(alpha, ev);
        if (beta <= alpha) break; // Alpha Beta Pruning
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const move of moves) {
        this.game.makeMove(move);
        const ev = this.minimax(depth - 1, alpha, beta, true);
        this.game.undoMove(move);
        minEval = Math.min(minEval, ev);
        beta = Math.min(beta, ev);
        if (beta <= alpha) break;
      }
      return minEval;
    }
  }

  getBestMove() {
    this.nodesEvaluated = 0;
    // Depth 2 cho bản Tệ, Depth 4 cho bản Thông minh
    const depth = this.isSmart ? 4 : 2; 

    const moves = this.game.getLegalMoves(this.game.turn);
    if (moves.length === 0) return null;

    if (this.isSmart) {
      moves.sort((a, b) => {
        let scoreA = a.captured ? PIECE_VALUES[a.captured.toUpperCase()] : 0;
        let scoreB = b.captured ? PIECE_VALUES[b.captured.toUpperCase()] : 0;
        return scoreB - scoreA;
      });
    }

    let bestMove = null;
    let maxEval = -Infinity;

    for (const move of moves) {
      this.game.makeMove(move);
      const ev = this.minimax(depth - 1, -Infinity, Infinity, false);
      this.game.undoMove(move);

      if (ev > maxEval || bestMove === null) {
        maxEval = ev;
        bestMove = move;
      }
    }
    
    console.log(`AI Evaluated ${this.nodesEvaluated} nodes. Best Move Score: ${maxEval}`);
    return bestMove;
  }
}
