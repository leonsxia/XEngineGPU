import { MathUtils } from 'three';
import { Plane } from '../../Models';
import { PHYSICS_TYPES } from '../../utils/constants';
import { GLOBALS } from '../../../systems/globals';

class CollisionPlane extends Plane {

    isOBB = false;
    isCollision = true;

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

        if (GLOBALS.CURRENT_PHYSICS === PHYSICS_TYPES.SIMPLE) {

            this.setRotationY(MathUtils.degToRad(value));

        } else {

            super.rotationYDegree = value;

        }

    }

    update() {

        super.updateTexScale();

    }

}

export { CollisionPlane };