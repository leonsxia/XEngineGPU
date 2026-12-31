import { Plane } from '../../Models';

class CollisionPlane extends Plane {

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

    update() {

        super.updateTexScale();

    }

}

export { CollisionPlane };