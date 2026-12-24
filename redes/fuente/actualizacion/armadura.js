  armadura({ b, h, H, z, m, g, ink }) {
    const st = m('#5c6a88', 'metal'), lt = m('#94a6c4', 'metal'), dk = m('#2e3650', 'metal'), gold = m('#b88a3a', 'metal'), cape = m('#2a3f6a', 'tela'), cape2 = m('#1e2d50', 'tela'), GH = '#5affc0', gh = g(GH), gh2 = g('#d8ffee');
    // capa rota que ondea
    times(6, k => { const x = (k - 2.5) * 1.45, T = b.sub(x, 4.6, z - 6.6, (o, t) => { o.rotation.x = 0.06 + Math.sin(t * 1.5 + k) * 0.06; o.rotation.z = Math.sin(t * 1.1 + k * 0.8) * 0.05; }); T.plate(k % 2 ? cape : cape2, [[-0.9, 0.6], [0.9, 0.6], [0.85, -5.2 - (k % 3)], [0.3, -4.4 - (k % 2)], [-0.1, -6.4 + (k % 2)], [-0.5, -4.8], [-0.85, -5.8]], 0.16); });
    // espadón a la espalda
    const W = b.sub(-2.9, 7.2, z - 6.4, (o, t) => { o.rotation.z = 0.5 + Math.sin(t * 0.8) * 0.02; });
    W.box(lt, 0, -2.6, 0, 1.05, 6.4, 0.3); W.box(dk, 0, -2.6, 0.12, 0.24, 6, 0.2); W.box(gold, 0, 0.75, 0, 3, 0.45, 0.55); W.cyl(dk, 0, 1.8, 0, 0.22, 0.22, 1.8); W.gem(gh, 0, 3, 0, 0.45);
    // peto abierto: por la grieta se ve que adentro no hay nadie
    b.torso(st, z - 4.4, { w: 3.4, y: 3.8, d: 1.8, waist: 0.72, neck: 0, sq: 3, pecs: 0.9 });
    b.tor(dk, 0, 4.3, z - 4.3, 1.5, 0.42, Math.PI / 2, 0, 0, 14); b.cyl(ink, 0, 4.2, z - 4.3, 1.35, 1.35, 0.5);
    b.plate(ink, [[0.3, 3.4], [0.9, 2.5], [0.35, 1.9], [0.8, 0.8], [0.1, -0.2], [-0.1, 0.9], [-0.5, 1.7], [-0.05, 2.4]], 0.2, 0.2, 0, z - 2.3);
    b.plate(gh, [[0.25, 2.9], [0.55, 2.4], [0.2, 1.9], [0.5, 0.9], [0.12, 0.3], [0.08, 1], [-0.2, 1.7], [0.1, 2.4]], 0.14, 0.2, 0, z - 2.1);
    b.loft(gold, [[-0.2, 2.75, 1.75], [0.35, 2.65, 1.7]], { at: [0, -0.3, z - 4.3], sq: 3 });
    sides(s => { times(3, k => b.loft(k % 2 ? lt : st, [[-0.55, 1.85 - k * 0.24, 1.7 - k * 0.2], [0, 1.7 - k * 0.2, 1.55 - k * 0.2], [0.5, 0.8, 0.8]], { at: [s * (3.7 + k * 0.34), 4.7 - k * 0.6, z - 4.2, 0, 0, -s * (0.22 + k * 0.2)], n: 10 })); b.cone(lt, s * 4.4, 6.1, z - 4.2, 0.36, 1.7, 0, 0, -s * 0.45, 5); b.tube(gold, [[s * 0.4, 3.9, z - 2.7], [s * 1.7, 3.8, z - 2.5], [s * 2.9, 3.5, z - 2.9]], 0.14); });
    // fuego fantasma que sale del cuello y sostiene el yelmo
    b.fire(0, 4.5, z - 4.2, 1.5, GH, '#d8ffee'); sides(s => b.fire(s * 0.8, 4.4, z - 4, 0.95, '#2fc89a', GH));
    // yelmo suelto, flotando
    H.position.set(0, 7.9, z - 3.8);
    const y = h.sub(0, 0, 0, (o, t) => { o.position.y = Math.sin(t * 1.3) * 0.28; o.rotation.z = Math.sin(t * 0.9) * 0.07; });
    y.skull(st, 1.7, 2, 1.65, { jaw: 0.96, chin: 0.7, sq: 2.8, top: 0.5 }); y.tube(lt, [[0, 2.05, -1.3], [0, 2.35, 0], [0, 1.8, 1.4], [0, 0.95, 1.75]], [0.14, 0.32, 0.3, 0.14], { n: 5 });
    y.box(ink, 0, 0.35, 1.45, 2.9, 0.95, 0.5); sides(s => { y.gem(gh, s * 0.66, 0.35, 1.76, 0.46, 0.3, 0.2); y.box(gh2, s * 0.6, 0.38, 1.92, 0.2, 0.2, 0.1); y.box(lt, s * 0.85, 1, 1.62, 1.75, 0.36, 0.5, 0, 0, s * 0.2); });
    y.plate(lt, [[-1.4, 0], [-0.3, -0.1], [0, 0.6], [0.3, -0.1], [1.4, 0], [1.05, -1.5], [0, -2.2], [-1.05, -1.5]], 0.3, 0, -0.15, 1.6); times(4, k => y.box(ink, -0.6 + k * 0.4, -1, 1.85, 0.16, 0.9, 0.12));
    sides(s => y.blob(gold, s * 1.75, 0.4, 0, 0.3, 0.5, 0.5));
    times(5, k => y.tube(k % 2 ? cape : cape2, [[0, 2.1, -0.2 - k * 0.2], [(k - 2) * 0.25, 3.6 - k * 0.15, -0.9 - k * 0.3], [(k - 2) * 0.5, 3 - k * 0.3, -2.2 - k * 0.2]], [0.3, 0.44, 0.05], { flat: 0.6 }));
    return { sh: [3.8, 3.9, z - 4.2], arm: st, aw: 1.12, style: 'placa', hand: dk, nail: gh, hs: 1.08 };
  },
