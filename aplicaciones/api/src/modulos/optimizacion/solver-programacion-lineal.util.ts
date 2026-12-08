/**
 * Solver determinístico de Programación Lineal (Método Simplex Primal con Regla de Bland).
 * Resuelve problemas de maximización:
 *   Max Z = c^T * y
 *   sujeto a: A * y <= b,  y >= 0,  b >= 0
 *
 * Implementado en TypeScript puro sin binarios nativos para máxima portabilidad y auditabilidad académica.
 */

export interface ProblemaLineal {
  coeficientesObjetivo: number[];
  matrizRestricciones: number[][];
  ladoDerecho: number[];
}

export interface ResultadoSimplex {
  valoresVariables: number[];
  valorObjetivo: number;
  iteraciones: number;
  optimo: boolean;
}

const EPSILON = 1e-9;

export function resolverSimplexMaximizacion(problema: ProblemaLineal): ResultadoSimplex {
  const { coeficientesObjetivo: c, matrizRestricciones: A, ladoDerecho: b } = problema;
  const numVars = c.length;
  const numRestr = A.length;
  const totalCols = numVars + numRestr + 1; // variables + holguras + RHS

  // Construir tableau Simplex: filas 0..m-1 restricciones, fila m función objetivo (-c)
  const tableau: number[][] = Array.from({ length: numRestr + 1 }, () =>
    new Array<number>(totalCols).fill(0)
  );
  const base: number[] = new Array<number>(numRestr);

  for (let i = 0; i < numRestr; i++) {
    for (let j = 0; j < numVars; j++) {
      tableau[i][j] = A[i][j];
    }
    tableau[i][numVars + i] = 1; // Variable de holgura s_i
    tableau[i][totalCols - 1] = Math.max(0, b[i]);
    base[i] = numVars + i;
  }

  for (let j = 0; j < numVars; j++) {
    tableau[numRestr][j] = -c[j];
  }

  let iteraciones = 0;
  const maxIteraciones = 500;
  let optimo = true;

  while (iteraciones < maxIteraciones) {
    // Regla de entrada: coeficiente más negativo (con desempate por menor índice - Regla de Bland)
    let colEntrante = -1;
    let minCoef = -EPSILON;
    for (let j = 0; j < numVars + numRestr; j++) {
      if (tableau[numRestr][j] < minCoef) {
        minCoef = tableau[numRestr][j];
        colEntrante = j;
      }
    }
    if (colEntrante === -1) {
      break; // Solución óptima global alcanzada
    }

    // Prueba de razón mínima para fila saliente
    let filaSaliente = -1;
    let minRazon = Number.POSITIVE_INFINITY;
    for (let i = 0; i < numRestr; i++) {
      const aij = tableau[i][colEntrante];
      if (aij > EPSILON) {
        const razon = tableau[i][totalCols - 1] / aij;
        if (razon < minRazon - EPSILON) {
          minRazon = razon;
          filaSaliente = i;
        }
      }
    }

    if (filaSaliente === -1) {
      optimo = false; // Problema no acotado
      break;
    }

    // Operación de pivoteo Gauss-Jordan
    const pivote = tableau[filaSaliente][colEntrante];
    for (let j = 0; j < totalCols; j++) {
      tableau[filaSaliente][j] /= pivote;
    }
    for (let i = 0; i <= numRestr; i++) {
      if (i === filaSaliente) continue;
      const factor = tableau[i][colEntrante];
      if (Math.abs(factor) > EPSILON) {
        for (let j = 0; j < totalCols; j++) {
          tableau[i][j] -= factor * tableau[filaSaliente][j];
        }
      }
    }

    base[filaSaliente] = colEntrante;
    iteraciones++;
  }

  const valoresVariables = new Array<number>(numVars).fill(0);
  for (let i = 0; i < numRestr; i++) {
    if (base[i] < numVars) {
      valoresVariables[base[i]] = Math.max(0, tableau[i][totalCols - 1]);
    }
  }

  return {
    valoresVariables,
    valorObjetivo: tableau[numRestr][totalCols - 1],
    iteraciones,
    optimo,
  };
}
