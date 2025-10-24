import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../database/connection';
import bcrypt from 'bcryptjs';

interface UserAttributes {
  id: string;
  email: string;
  password: string;
  name: string;
  mobile_number: string;
  role: 'student' | 'staff' | 'admin';
  registration_number?: string;
  parent_mobile?: string;
  is_active: boolean;
  last_login?: Date;
  face_descriptor?: number[];
  created_at: Date;
  updated_at: Date;
}

interface UserCreationAttributes extends Optional<UserAttributes, 'id' | 'created_at' | 'updated_at' | 'last_login' | 'face_descriptor'> {}

class User extends Model<UserAttributes, UserCreationAttributes> implements UserAttributes {
  public id!: string;
  public email!: string;
  public password!: string;
  public name!: string;
  public mobile_number!: string;
  public role!: 'student' | 'staff' | 'admin';
  public registration_number?: string;
  public parent_mobile?: string;
  public is_active!: boolean;
  public last_login?: Date;
  public face_descriptor?: number[];
  public created_at!: Date;
  public updated_at!: Date;

  // Instance methods
  public async validatePassword(password: string): Promise<boolean> {
    return bcrypt.compare(password, this.password);
  }

  public async setPassword(password: string): Promise<void> {
    const saltRounds = 12;
    this.password = await bcrypt.hash(password, saltRounds);
  }

  public toJSON(): object {
    const values = { ...this.get() };
    delete values.password;
    return values;
  }
}

User.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        len: [6, 255],
      },
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        len: [2, 100],
      },
    },
    mobile_number: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        is: /^\+?[1-9]\d{1,14}$/,
      },
    },
    role: {
      type: DataTypes.ENUM('student', 'staff', 'admin'),
      allowNull: false,
      defaultValue: 'student',
    },
    registration_number: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
    },
    parent_mobile: {
      type: DataTypes.STRING,
      allowNull: true,
      validate: {
        is: /^\+?[1-9]\d{1,14}$/,
      },
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    last_login: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    face_descriptor: {
      type: DataTypes.ARRAY(DataTypes.FLOAT),
      allowNull: true,
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    modelName: 'User',
    tableName: 'users',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    hooks: {
      beforeCreate: async (user: User) => {
        if (user.password) {
          await user.setPassword(user.password);
        }
      },
      beforeUpdate: async (user: User) => {
        if (user.changed('password')) {
          await user.setPassword(user.password);
        }
      },
    },
  }
);

export default User;