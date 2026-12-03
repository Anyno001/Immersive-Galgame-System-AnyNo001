const TAU = Math.PI * 2;

// 极简平面矢量地标符号：双同心圆环 + 几何细线图标，替代原有的立体微型屋顶拼块。
function drawRingBase(ctx, pal, radius = 17) {
    // 极克制背景微光，让节点从底图平面中浮现。
    const glow = ctx.createRadialGradient(0, 0, radius * 0.4, 0, 0, radius * 2.1);
    glow.addColorStop(0, pal.landmarkGlow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 2.1, 0, TAU);
    ctx.fill();

    // 外细环
    ctx.strokeStyle = pal.landmarkRingOuter;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 5.5, 0, TAU);
    ctx.stroke();

    // 内底圆 + 主环
    ctx.fillStyle = pal.landmarkFill;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = pal.landmarkRing;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.stroke();

    // 内精细装饰环
    ctx.strokeStyle = pal.landmarkRingOuter;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.arc(0, 0, radius - 3.2, 0, TAU);
    ctx.stroke();
}

const ICONS = {
    residential(ctx) {
        ctx.beginPath();
        ctx.moveTo(-6, 0.5); ctx.lineTo(0, -5.5); ctx.lineTo(6, 0.5);
        ctx.moveTo(-4.2, -0.8); ctx.lineTo(-4.2, 5.2); ctx.lineTo(4.2, 5.2); ctx.lineTo(4.2, -0.8);
        ctx.stroke();
    },
    school(ctx) {
        ctx.beginPath();
        ctx.moveTo(-6.5, -1); ctx.lineTo(0, -4.8); ctx.lineTo(6.5, -1); ctx.lineTo(0, 2.8); ctx.closePath();
        ctx.moveTo(-4, 0.8); ctx.lineTo(-4, 4.4); ctx.quadraticCurveTo(0, 6.2, 4, 4.4); ctx.lineTo(4, 0.8);
        ctx.stroke();
    },
    station(ctx) {
        ctx.beginPath();
        ctx.rect(-4.5, -5.5, 9, 8.5);
        ctx.moveTo(-4.5, -0.5); ctx.lineTo(4.5, -0.5);
        ctx.moveTo(-2.5, 3); ctx.lineTo(-4.5, 6);
        ctx.moveTo(2.5, 3); ctx.lineTo(4.5, 6);
        ctx.stroke();
    },
    shrine(ctx) {
        ctx.beginPath();
        ctx.moveTo(-6.5, -4.5); ctx.lineTo(6.5, -4.5);
        ctx.moveTo(-5, -1.5); ctx.lineTo(5, -1.5);
        ctx.moveTo(-3.5, -4.5); ctx.lineTo(-3.5, 5.5);
        ctx.moveTo(3.5, -4.5); ctx.lineTo(3.5, 5.5);
        ctx.stroke();
    },
    park(ctx) {
        ctx.beginPath();
        ctx.moveTo(0, -6.2); ctx.lineTo(5, 1.5); ctx.lineTo(-5, 1.5); ctx.closePath();
        ctx.moveTo(0, 1.5); ctx.lineTo(0, 5.8);
        ctx.stroke();
    },
    tower(ctx) {
        ctx.beginPath();
        ctx.moveTo(0, -6.5); ctx.lineTo(2.6, 5.5); ctx.lineTo(-2.6, 5.5); ctx.closePath();
        ctx.moveTo(-4.8, 5.5); ctx.lineTo(4.8, 5.5);
        ctx.stroke();
    },
    castle(ctx) {
        ctx.beginPath();
        ctx.moveTo(-5.5, 5.5); ctx.lineTo(-5.5, -4.5); ctx.lineTo(-3, -4.5); ctx.lineTo(-3, -2);
        ctx.lineTo(-1, -2); ctx.lineTo(-1, -4.5); ctx.lineTo(1, -4.5); ctx.lineTo(1, -2);
        ctx.lineTo(3, -2); ctx.lineTo(3, -4.5); ctx.lineTo(5.5, -4.5); ctx.lineTo(5.5, 5.5); ctx.closePath();
        ctx.stroke();
    },
    hospital(ctx) {
        ctx.beginPath();
        ctx.moveTo(0, -5); ctx.lineTo(0, 5);
        ctx.moveTo(-5, 0); ctx.lineTo(5, 0);
        ctx.stroke();
    },
    public(ctx) {
        ctx.beginPath();
        ctx.moveTo(-6, -2.5); ctx.lineTo(0, -6); ctx.lineTo(6, -2.5); ctx.closePath();
        ctx.moveTo(-4.2, -2.5); ctx.lineTo(-4.2, 4.5);
        ctx.moveTo(0, -2.5); ctx.lineTo(0, 4.5);
        ctx.moveTo(4.2, -2.5); ctx.lineTo(4.2, 4.5);
        ctx.moveTo(-6, 4.8); ctx.lineTo(6, 4.8);
        ctx.stroke();
    },
    commercial(ctx) {
        ctx.beginPath();
        ctx.moveTo(0, -5.8); ctx.lineTo(5.8, 0); ctx.lineTo(0, 5.8); ctx.lineTo(-5.8, 0); ctx.closePath();
        ctx.moveTo(-2.2, 0); ctx.lineTo(0, -2.2); ctx.lineTo(2.2, 0); ctx.lineTo(0, 2.2); ctx.closePath();
        ctx.stroke();
    },
    pier(ctx) {
        ctx.beginPath();
        ctx.moveTo(0, -5.5); ctx.lineTo(0, 5);
        ctx.moveTo(-4.5, -2.5); ctx.lineTo(4.5, -2.5);
        ctx.arc(0, 1.5, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
    },
    shore(ctx) {
        ctx.beginPath();
        ctx.moveTo(-6, -1.5); ctx.quadraticCurveTo(-3, -4, 0, -1.5); ctx.quadraticCurveTo(3, 1, 6, -1.5);
        ctx.moveTo(-6, 2.5); ctx.quadraticCurveTo(-3, 0, 0, 2.5); ctx.quadraticCurveTo(3, 5, 6, 2.5);
        ctx.stroke();
    },
    lake(ctx) {
        ICONS.shore(ctx);
    },
    bridge(ctx) {
        ctx.beginPath();
        ctx.moveTo(-6.5, -2.2); ctx.lineTo(6.5, -2.2);
        ctx.moveTo(-5.5, 3.5); ctx.quadraticCurveTo(0, -3.5, 5.5, 3.5);
        ctx.stroke();
    },
    generic(ctx) {
        ctx.beginPath();
        ctx.moveTo(0, -5.5); ctx.lineTo(1.6, -1.6); ctx.lineTo(5.5, 0); ctx.lineTo(1.6, 1.6);
        ctx.lineTo(0, 5.5); ctx.lineTo(-1.6, 1.6); ctx.lineTo(-5.5, 0); ctx.lineTo(-1.6, -1.6); ctx.closePath();
        ctx.stroke();
    },
};

export function drawLandmark(ctx, pal, landmark) {
    // 图标始终正向朝上，不随道路倾角歪斜，读图更清晰。
    ctx.save();
    drawRingBase(ctx, pal, 16.5);
    ctx.strokeStyle = pal.landmarkIcon;
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const fn = ICONS[landmark.kind] || ICONS.generic;
    fn(ctx);
    ctx.restore();
}

// 平面制图下：球场与停车场只画极低对比度平面线框，不画高饱和杂色，汽车和小船不渲染。
export function drawCourt(ctx, pal, court) {
    ctx.save();
    ctx.translate(court.x, court.y);
    ctx.rotate(court.angle);
    ctx.fillStyle = pal.plaza;
    ctx.fillRect(-court.w / 2, -court.h / 2, court.w, court.h);
    ctx.strokeStyle = pal.plazaEdge;
    ctx.lineWidth = 0.8;
    ctx.strokeRect(-court.w / 2, -court.h / 2, court.w, court.h);
    ctx.beginPath();
    ctx.moveTo(0, -court.h / 2);
    ctx.lineTo(0, court.h / 2);
    ctx.stroke();
    ctx.restore();
}

export function drawParking(ctx, pal, lot) {
    ctx.save();
    ctx.translate(lot.x, lot.y);
    ctx.rotate(lot.angle);
    ctx.fillStyle = pal.plaza;
    ctx.fillRect(-lot.w / 2, -lot.h / 2, lot.w, lot.h);
    ctx.strokeStyle = pal.plazaEdge;
    ctx.lineWidth = 0.7;
    ctx.strokeRect(-lot.w / 2, -lot.h / 2, lot.w, lot.h);
    ctx.restore();
}

export function drawCar() { /* 平面化制图不画微型汽车 */ }
export function drawBoat() { /* 平面化制图不画微型船只 */ }
