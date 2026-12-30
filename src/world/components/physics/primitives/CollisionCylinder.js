import { Cylinder } from '../../Models';

class CollisionCylinder extends Cylinder {

    isOBB = false;

    constructor(specs) {

        super(specs);

    }

}

export { CollisionCylinder };