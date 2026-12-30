import { MathUtils } from 'three';
import { TrianglePlane } from '../../Models';

class CollisionTrianglePlane extends TrianglePlane {

    isOBB = false;
    isTriangle = true;

    constructor(specs) {

        super(specs);

    }

    get rotationY() {

        return this.mesh.rotation.y;

    }

    setRotationY(y) {

        this.setRotation([0, y, 0]);

        return this;

    }

    get rotationYDegree() {

        return MathUtils.radToDeg(this.rotationY);

    }

    set rotationYDegree(value) {

        this.setRotationY(MathUtils.degToRad(value));

    }

}

export { CollisionTrianglePlane };