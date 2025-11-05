function clamp(min, max, value) {
    return Math.min(Math.max(value, min), max);
};

class Point {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }
}

class Line {
    constructor(x1, y1, x2, y2) {
        this.x1 = x1;
        this.y1 = y1;
        this.x2 = x2;
        this.y2 = y2;

        // parametric function in the form of x(t) = x1 + (x2 - x1)t, y(t) = y1 + (y2 - y1)t for t in [0, 1]
        // parametric function in the form of x(t) = (a*t)+b, y(t) = (c*t)+d for t in [0, 1]
        this.a = x2 - x1;
        this.b = x1;
        this.c = y2 - y1;
        this.d = y1;
    }
}

class Arc {
    constructor(x, y, radius, startAngle, endAngle) {
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.startAngle = startAngle;
        this.endAngle = endAngle;

        // parametric function in the form of x(t) = x + r*cos((l*t) + w), y(t) = y + r*sin((l*t) * w) for theta in [0, 1]
        this.r = radius;
        this.l = endAngle - startAngle;
        this.w = startAngle;
    }
}

class Circle {
    constructor(x, y, radius, color) {
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.color = color;
    }
}

class Rectangle {
    constructor(x, y, xDist, yDist, color) {
        this.x = x;
        this.y = y;
        this.xDist = xDist;
        this.yDist = yDist;
        this.color = color;
    }
}

class Union {
    constructor(shapeA, shapeB) {
        this.shapeA = shapeA;
        this.shapeB = shapeB;
    }
}

class Intersection {
    constructor(shapeA, shapeB) {
        this.shapeA = shapeA;
        this.shapeB = shapeB;
    }
}

class Difference {
    constructor(shapeA, shapeB) {
        this.shapeA = shapeA;
        this.shapeB = shapeB;
    }
}

function getPointAlongCurve(curve, t) {
    if (curve instanceof Line) {
        return getPointAlongLine(curve, t);
    } else if (curve instanceof Arc) {
        return getPointAlongArc(curve, t);
    }
    throw new Error("Unsupported curve for point calculation");
}

function getPointAlongLine(line, t) {
    return new Point((line.a * t) + line.b, (line.c * t) + line.d);
}

function getPointAlongArc(arc, t) {
    return new Point(arc.x + arc.r * Math.cos((arc.l * t) + arc.w), arc.y + arc.r * Math.sin((arc.l * t) + arc.w));
}

function sdf(shape, point) {
    if (shape instanceof Circle) {
        return sdfCircle(shape, point);
    } else if (shape instanceof Rectangle) {
        return sdfRectangle(shape, point);
    } else if (shape instanceof Union) {
        return sdfUnion(shape, point);
    } else if (shape instanceof Intersection) {
        return sdfIntersection(shape, point);
    } else if (shape instanceof Difference) {
        return sdfDifference(shape, point);
    }
    throw new Error("Unsupported shape for SDF calculation");
}

function sdfCircle(circle, point) {
    let dx = point.x - circle.x;
    let dy = point.y - circle.y;
    return Math.sqrt(dx * dx + dy * dy) - circle.radius;
}

function sdfRectangle(rectangle, point) {
    const transformedPoint = new Point(Math.abs(point.x - rectangle.x), Math.abs(point.y - rectangle.y));
    const dx = Math.max(transformedPoint.x - rectangle.xDist, 0);
    const dy = Math.max(transformedPoint.y - rectangle.yDist, 0);
    const d = Math.sqrt(dx * dx + dy * dy);
    const insideDistance = Math.min(Math.max(transformedPoint.x - rectangle.xDist, transformedPoint.y - rectangle.yDist), 0);
    return d + insideDistance;
}

function sdfUnion(union, point) {
    return Math.min(sdf(union.shapeA, point), sdf(union.shapeB, point));
}

function sdfIntersection(intersection, point) {
    return Math.max(sdf(intersection.shapeA, point), sdf(intersection.shapeB, point));
}

function sdfDifference(difference, point) {
    return Math.max(-sdf(difference.shapeA, point), sdf(difference.shapeB, point));
}

function intersections(curve, sdf) {
    if (curve instanceof Line) {
        if (sdf instanceof Circle) {
            return intersectionsLineCircle(curve, sdf);
        }
        else if (sdf instanceof Rectangle) {
            return intersectionsLineRectangle(curve, sdf);
        }
        else if (sdf instanceof Union) {
            return intersectionsLineUnion(curve, sdf);
        }
        else if (sdf instanceof Intersection) {
            return intersectionsLineIntersection(curve, sdf);
        }
        else if (sdf instanceof Difference) {
            return intersectionsLineDifference(curve, sdf);
        }
    } else if (curve instanceof Arc) {
        if (sdf instanceof Circle) {
            return intersectionsArcCircle(curve, sdf);
        }
        else if (sdf instanceof Rectangle) {
            return intersectionsArcRectangle(curve, sdf);
        }
        else if (sdf instanceof Union) {
            return intersectionsArcUnion(curve, sdf);
        }
        else if (sdf instanceof Intersection) {
            return intersectionsArcIntersection(curve, sdf);
        }
        else if (sdf instanceof Difference) {
            return intersectionsArcDifference(curve, sdf);
        }
    }

    throw new Error("Unsupported curve or SDF for intersection calculation");
}

function intersectionsLineCircle(line, circle) {
    let a = line.a * line.a + line.c * line.c;
    let b = 2 * ((line.a * (line.b - circle.x)) + (line.c * (line.d - circle.y)));
    let c = ((line.b - circle.x) * (line.b - circle.x)) + ((line.d - circle.y) * (line.d - circle.y)) - (circle.radius * circle.radius);

    let discriminant = b * b - 4 * a * c;
    if (discriminant < 0) {
        return [];
    }
    let t1 = clamp(0, 1, (-b - Math.sqrt(discriminant)) / (2 * a));
    let t2 = clamp(0, 1, (-b + Math.sqrt(discriminant)) / (2 * a));

    if (t2 <= 0 || t1 >= 1) {
        return [];
    }

    return [t1, t2];
}

function intersectionsLineRectangle(line, rectangle) {
    const left = rectangle.x - rectangle.xDist;
    const right = rectangle.x + rectangle.xDist;
    const top = rectangle.y - rectangle.yDist;
    const bottom = rectangle.y + rectangle.yDist;
    let tValues = [];

    if (sdfRectangle(rectangle, new Point(line.x1, line.y1)) < 0) {
        tValues.push(0);
    }

    // Check intersection with left edge
    if (line.a !== 0) {
        let tLeft = (left - line.b) / line.a;
        let yLeft = line.c * tLeft + line.d;
        if (tLeft >= 0 && tLeft <= 1 && yLeft >= top && yLeft <= bottom) {
            tValues.push(tLeft);
        }
    }
    // Check intersection with right edge
    if (line.a !== 0) {
        let tRight = (right - line.b) / line.a;
        let yRight = line.c * tRight + line.d;
        if (tRight >= 0 && tRight <= 1 && yRight >= top && yRight <= bottom) {
            tValues.push(tRight);
        }
    }
    // Check intersection with top edge
    if (line.c !== 0) {
        let tTop = (top - line.d) / line.c;
        let xTop = line.a * tTop + line.b;
        if (tTop >= 0 && tTop <= 1 && xTop >= left && xTop <= right) {
            tValues.push(tTop);
        }
    }
    // Check intersection with bottom edge
    if (line.c !== 0) {
        let tBottom = (bottom - line.d) / line.c;
        let xBottom = line.a * tBottom + line.b;
        if (tBottom >= 0 && tBottom <= 1 && xBottom >= left && xBottom <= right) {
            tValues.push(tBottom);
        }
    }

    if (tValues.length == 1) {
        tValues.push(1);
    }

    return tValues;
}
function intersectionsLineUnion(line, union) {
    let tValues = [];

    let tValuesA = intersections(line, union.shapeA);
    for (let t of tValuesA) {
        let point = getPointAlongCurve(line, t);
        if (sdf(union.shapeA, point) < sdf(union.shapeB, point)) {
            tValues.push(t);
        }
    }

    let tValuesB = intersections(line, union.shapeB);
    for (let t of tValuesB) {
        let point = getPointAlongCurve(line, t);
        if (sdf(union.shapeB, point) < sdf(union.shapeA, point)) {
            tValues.push(t);
        }
    }
    return tValues;
}

function intersectionsLineIntersection(line, intersection) {
    let tValues = [];
    let tValuesA = intersections(line, intersection.shapeA);
    for (let t of tValuesA) {
        let point = getPointAlongCurve(line, t);
        if (sdf(intersection.shapeA, point) > sdf(intersection.shapeB, point)) {
            tValues.push(t);
        }
    }

    let tValuesB = intersections(line, intersection.shapeB);
    for (let t of tValuesB) {
        let point = getPointAlongCurve(line, t);
        if (sdf(intersection.shapeB, point) > sdf(intersection.shapeA, point)) {
            tValues.push(t);
        }
    }
    return tValues;
}

function intersectionsLineDifference(line, difference) {
    let tValues = [];
    let tValuesA = intersections(line, difference.shapeA);
    for (let t of tValuesA) {
        let point = getPointAlongCurve(line, t);
        if (sdf(difference.shapeB, point) >= 0) {
            tValues.push(t);
        }
    }
    let tValuesB = intersections(line, difference.shapeB);
    for (let t of tValuesB) {
        let point = getPointAlongCurve(line, t);
        if (sdf(difference.shapeA, point) <= 0) {
            tValues.push(t);
        }
    }
    return tValues;
}

function intersectionsArcCircle(arc, circle) {
    // Placeholder for arc-circle intersection logic
    throw new Error("Arc-Circle intersection not implemented");
}
function intersectionsArcRectangle(arc, rectangle) {
    // Placeholder for arc-square intersection logic
    throw new Error("Arc-Rectangle intersection not implemented");
}
function intersectionsArcUnion(arc, union) {
    // Placeholder for arc-union intersection logic
    throw new Error("Arc-Union intersection not implemented");
}

function draw(shape, ctx) {
    if (shape instanceof Circle) {
        return drawCircle(shape, ctx);
    } else if (shape instanceof Rectangle) {
        return drawRectangle(shape, ctx);
    }
    else if (shape instanceof Line) {
        return drawLine(shape, ctx);
    }
    else if (shape instanceof Arc) {
        return drawArc(shape, ctx);
    }
    else if (shape instanceof Point) {
        return drawPoint(shape, ctx);
    }
    else if (shape instanceof Union) {
        return drawUnion(shape, ctx);
    }
    else if (shape instanceof Intersection) {
        return drawIntersection(shape, ctx);
    }
    else if (shape instanceof Difference) {
        return drawDifference(shape, ctx);
    }

    throw new Error("Unsupported shape for drawing");
}

function drawCircle(circle, ctx) {
    ctx.beginPath();
    ctx.arc(circle.x, circle.y, circle.radius, 0, Math.PI * 2, false);
    ctx.fillStyle = circle.color;
    ctx.fill();
    ctx.closePath();
}
function drawRectangle(rectangle, ctx) {
    ctx.fillStyle = rectangle.color;
    ctx.fillRect(rectangle.x - rectangle.xDist, rectangle.y - rectangle.yDist, rectangle.xDist * 2, rectangle.yDist * 2);
}
function drawLine(line, ctx) {
    ctx.beginPath();
    ctx.moveTo(line.x1, line.y1);
    ctx.lineTo(line.x2, line.y2);
    ctx.strokeStyle = 'black';
    ctx.stroke();
    ctx.closePath();
}
function drawArc(arc, ctx) {
    ctx.beginPath();
    ctx.arc(arc.x, arc.y, arc.radius, arc.startAngle, arc.endAngle, false);
    ctx.strokeStyle = 'black';
    ctx.stroke();
    ctx.closePath();
}
function drawPoint(point, ctx) {
    ctx.beginPath();
    ctx.arc(point.x, point.y, 5, 0, Math.PI * 2, false);
    ctx.fillStyle = 'orange';
    ctx.fill();
    ctx.closePath();
}
function drawUnion(union, ctx) {
    draw(union.shapeA, ctx);
    draw(union.shapeB, ctx);
}
function drawIntersection(intersection, ctx) {
    draw(intersection.shapeA, ctx);
    draw(intersection.shapeB, ctx);
}
function drawDifference(difference, ctx) {
    draw(difference.shapeA, ctx);
    draw(difference.shapeB, ctx);
}

function main() {
    const canvas = document.getElementById('shapesCanvas');
    const ctx = canvas.getContext('2d');

    let state = {
        mouseX: 0,
        mouseY: 0,
        x1: 0,
        y1: 0,
        x2: 0,
        y2: 0,
        start: false
    }

    canvas.addEventListener('mousemove', (evt) => {
        const rect = canvas.getBoundingClientRect();

        let x = evt.clientX - rect.left;
        let y = evt.clientY - rect.top;

        if (state.start) {
            state.x1 = x;
            state.y1 = y;
        }
        else {
            state.x2 = x;
            state.y2 = y;
        }
    });

    canvas.addEventListener('mousedown', (evt) => {
        state.start = !state.start;
    });

    function drawCallback() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        let shapes = [];
        shapes.push(new Circle(200, 200, 50, 'rgba(0,0,0,0.5)'));
        shapes.push(new Rectangle(400, 300, 100, 100, 'rgba(0,0,0,0.5)'));
        shapes.push(new Circle(600, 150, 30, 'rgba(0,0,0,0.5)'));
        shapes.push(new Rectangle(100, 400, 75, 100, 'rgba(0,0,0,0.5)'));

        shapes.push(new Union(new Circle(400, 600, 80, 'rgba(255,0,0,0.5)'), new Rectangle(500, 600, 100, 100, 'rgba(255,0,0,0.5)')));
        shapes.push(new Intersection(new Circle(700, 500, 80, 'rgba(0,255,0,0.5)'), new Rectangle(650, 450, 100, 100, 'rgba(0,255,0,0.5)')));
        shapes.push(new Difference(new Rectangle(800, 300, 100, 100, 'rgba(0,0,255,0.5)'), new Circle(850, 300, 60, 'rgba(0,0,255,0.5)')));

        for (let shape of shapes) {
            draw(shape, ctx);
        }

        // draw a line that goes from 0,0 to the mouse position
        const line1 = new Line(state.x1, state.y1, state.x2, state.y2);
        const arc1 = new Arc(300, 300, 80, 0, Math.PI / 2);

        draw(line1, ctx);
        draw(arc1, ctx);

        for (let shape of shapes) {
            const intersections1 = intersections(line1, shape);
            for (let t of intersections1) {
                const point = getPointAlongCurve(line1, t);
                draw(point, ctx);
            }
        }

        requestAnimationFrame(drawCallback);
    }

    requestAnimationFrame(drawCallback);
}

main();