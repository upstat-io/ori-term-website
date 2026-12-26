// Turns a picture made of light into letters. A scene is drawn small, with six samples for each cell. Then each cell looks
// for the letter whose shape comes closest to its samples, and only that letter is painted at the full size of the screen.
// So the costly part has few points to draw, and the letters are sharp on every screen.
import type { Grid } from './grid';
import { LETTERS, drawSheet } from './letters';
import { MATCH, PAINT, WHOLE_SCREEN } from './shaders/letters.glsl';

export type Values = Record<string, number | readonly number[]>;

interface Program {
  handle: WebGLProgram;
  places: Map<string, WebGLUniformLocation | null>;
}

/** More pixels than this would not be seen, but would have to be painted. */
const SHARPEST = 2;

/** Where each texture lies when it is read. The grid and what was found are never read in the same step. */
const UNITS: Record<string, number> = { light: 0, cells: 1, found: 1, sheet: 2, call: 3, mask: 4 };

export class Painter {
  private gl: WebGL2RenderingContext;
  private programs = new Map<string, Program>();
  private match: Program;
  private paint: Program;
  private textures: Record<'light' | 'found' | 'cells' | 'sheet', WebGLTexture>;
  private buffers: Record<'light' | 'found', WebGLFramebuffer>;
  /** Whether the processor has to draw because there is no graphics card for it. Moving pictures would take all of it. */
  readonly slow: boolean = false;
  private coarse = 1;
  /** Size of a cell in points of the page. */
  cell = { width: 8, height: 16 };

  constructor(private canvas: HTMLCanvasElement, private grid: Grid, private font: string) {
    const wish: WebGLContextAttributes = { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' };
    let gl = canvas.getContext('webgl2', { ...wish, failIfMajorPerformanceCaveat: true });
    if (!gl) {
      this.slow = true;
      gl = canvas.getContext('webgl2', wish);
    }
    if (!gl) throw new Error('no WebGL2');
    this.gl = gl;
    this.match = this.build(MATCH);
    this.paint = this.build(PAINT);
    const texture = (filter: number) => this.texture(filter);
    this.textures = { light: texture(gl.LINEAR), found: texture(gl.NEAREST), cells: texture(gl.NEAREST), sheet: texture(gl.NEAREST) };
    this.buffers = { light: gl.createFramebuffer()!, found: gl.createFramebuffer()! };
    this.resize();
  }

  /** Gives the scenes something to read: the picture of the call, one byte for each point, or the sign on a canvas. */
  picture(name: 'call' | 'mask', source: { bytes: Uint8Array; width: number } | HTMLCanvasElement) {
    const { gl } = this;
    const drawn = source instanceof HTMLCanvasElement;
    // A new texture is bound to the unit in use, so its own one has to be chosen before.
    gl.activeTexture(gl.TEXTURE0 + UNITS[name]!);
    this.texture(drawn ? gl.LINEAR : gl.NEAREST);
    if (drawn) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    else {
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, source.width, source.bytes.length / source.width, 0, gl.RED, gl.UNSIGNED_BYTE, source.bytes);
    }
  }

  /** Has the graphics card translate a scene ahead of time, so that its first picture is not late. */
  prepare(source: string) {
    if (!this.programs.has(source)) this.programs.set(source, this.build(source));
  }

  resize() {
    const { gl, canvas, grid, cell } = this;
    gl.activeTexture(gl.TEXTURE0);
    const { clientWidth, clientHeight } = canvas;
    // A card that is still too slow with larger letters has too many pixels to paint.
    const sharp = Math.min(this.coarse > 1.5 ? 1 : SHARPEST, devicePixelRatio || 1);
    // Whole pixels for each cell. A phone gets small cells, so that a picture still has enough of them.
    const across = Math.max(5 * sharp, Math.round((clientWidth / 220) * sharp), 5);
    const width = Math.round(Math.min(across, 14 * sharp) * this.coarse);
    const height = width * 2;
    cell.width = width / sharp;
    cell.height = height / sharp;
    grid.resize(Math.ceil(clientWidth / cell.width), Math.ceil(clientHeight / cell.height));
    canvas.width = Math.round(clientWidth * sharp);
    canvas.height = Math.round(clientHeight * sharp);

    const sheet = drawSheet(width, height, this.font);
    gl.bindTexture(gl.TEXTURE_2D, this.textures.sheet);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet.image);
    const target = (name: 'light' | 'found', w: number, h: number) => {
      gl.bindTexture(gl.TEXTURE_2D, this.textures[name]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.buffers[name]);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.textures[name], 0);
    };
    target('light', grid.columns * 2, grid.rows * 3);
    target('found', grid.columns, grid.rows);
    gl.bindTexture(gl.TEXTURE_2D, this.textures.cells);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, grid.columns, grid.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

    gl.useProgram(this.match.handle);
    gl.uniform3fv(this.place(this.match, 'shapes'), sheet.shapes);
    this.set(this.paint, { cell: [width, height], letters: LETTERS.length });
  }

  /** Paints one picture: the scene, and the letters of the grid over it. */
  draw(source: string, values: Values) {
    const { gl, grid, textures, buffers, canvas } = this;
    this.prepare(source);
    const scene = this.programs.get(source)!;
    const { columns, rows } = grid;

    gl.bindFramebuffer(gl.FRAMEBUFFER, buffers.light);
    gl.viewport(0, 0, columns * 2, rows * 3);
    this.set(scene, { call: UNITS.call!, mask: UNITS.mask!, size: [columns * 2, rows * 3], aspect: (columns * this.cell.width) / (rows * this.cell.height), ...values });
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, buffers.found);
    gl.viewport(0, 0, columns, rows);
    this.use(0, textures.light);
    this.use(1, textures.cells);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, columns, rows, gl.RGBA, gl.UNSIGNED_BYTE, grid.cells);
    this.set(this.match, { light: 0, cells: 1, rows });
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    this.use(1, textures.found);
    this.use(2, textures.sheet);
    this.set(this.paint, { light: 0, found: 1, sheet: 2, grid: [columns, rows], height: canvas.height });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Makes the letters larger, and so fewer. Says no when they are as large as the picture bears. */
  coarsen() {
    if (this.coarse > 1.6) return false;
    this.coarse *= 1.3;
    return true;
  }

  /** Gives the memory back at once, instead of whenever the browser gets to it. */
  end() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  private texture(filter: number) {
    const { gl } = this;
    const made = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return made;
  }

  private use(unit: number, texture: WebGLTexture) {
    this.gl.activeTexture(this.gl.TEXTURE0 + unit);
    this.gl.bindTexture(this.gl.TEXTURE_2D, texture);
  }

  private build(source: string): Program {
    const { gl } = this;
    const handle = gl.createProgram()!;
    for (const [kind, text] of [[gl.VERTEX_SHADER, WHOLE_SCREEN], [gl.FRAGMENT_SHADER, source]] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(handle, shader);
      gl.deleteShader(shader);
    }
    // Whether it worked is asked at the first use, since the question makes the browser wait for the answer.
    gl.linkProgram(handle);
    return { handle, places: new Map() };
  }

  private place(program: Program, name: string) {
    if (!program.places.has(name)) {
      if (!program.places.size && !this.gl.getProgramParameter(program.handle, this.gl.LINK_STATUS) && !this.gl.isContextLost()) {
        throw new Error(this.gl.getProgramInfoLog(program.handle) || 'a scene does not link');
      }
      program.places.set(name, this.gl.getUniformLocation(program.handle, name));
    }
    return program.places.get(name)!;
  }

  private set(program: Program, values: Values) {
    const { gl } = this;
    gl.useProgram(program.handle);
    for (const [name, value] of Object.entries(values)) {
      const place = this.place(program, name);
      if (typeof value === 'number') {
        if (name in UNITS) gl.uniform1i(place, value);
        else gl.uniform1f(place, value);
      } else gl[`uniform${value.length as 2 | 3 | 4}fv`](place, value as number[]);
    }
  }
}
