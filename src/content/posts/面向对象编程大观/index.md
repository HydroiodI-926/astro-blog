---
title: 面向对象编程大观
published: 2026-09-18
tags:
  - oop
  - Java
  - CPP
  - Python
category: 开发笔记
description: 总结多门语言的oop特性和用法
---
# 程序入口

| 语言     | 是否必须固定入口                                         |
| ------ | ------------------------------------------------ |
| C++    | 必须有全局 `main()`                                   |
| Java   | 必须有类中的 `public static void main(...)` 才能作为普通程序入口 |
| Python | 不必须有 `main()`，脚本可以直接从上到下执行                       |

- cpp的程序入口必须是独立的全局main()函数，负责启动对象和调用程序逻辑
- java只有方法的概念，没有裸露的/脱离类存在的函数，因此需要主函数作为程序入口
- python并不强调入口概念

Java主入口
```java
public class demo {
    public static void main(String[] args){
        System.out.println();
    }
}
```

c++主入口
```cpp
int main(){
	std::cout<<"";
	return 0;
}
```

Python主入口
```python
def main():
	print()

if __name__ == "__main__":
	main()
```

# 面向对象

对象：把相关 **数据** 和 **方法** 组织成为一个整体看待
面向对象： 利用对象进行软件开发

# 类
用来限定/描述实例对象

## 类的普通对象创建
| 语言     | 普通对象创建                         |
| ------ | ------------------------------ |
| Java   | 通常 `new Student()`             |
| C++    | `Student s;` 或 `new Student()` |
| Python | `Student()`，内部调用 `__new__`     |

其中java中的 new的的工作流程如下：
	Java new
	   ↓
	创建对象所需空间
	   ↓
	对象初始化
	   ↓
	执行构造方法
	   ↓
	得到对象引用

例如：

```java
Student s = new Student();
```

可以拆成：

```
Student s      → 声明引用变量
new            → 创建对象
Student()      → 构造方法完成初始化
=              → 让 s 引用该对象
```

## 对象自身引用
一般情况下，类的方法里面可能会定义与属性变量名相同的变量名，那么此时就会和类属性冲突，一般会符合就近原则，即方法中默认认为同名的变量的意义是局部定义的意义，通过关键字，以便区分同名的属性和局部变量。Java c++ 都是用this，并且不需要在代码中写出来，而python的self需要在方法的参数表里面写出来，本质都是**在类的方法内部明确指向当前对象的成员**，解决局部变量、参数和成员变量同名时的歧义。
```java
public class Student {   
    private int age;  
    public void setAge(int age){  
        this.age=age;  
    }  
}
```


# 封装

封装：**隐藏对象内部的实现细节，只向外暴露必要、统一、受控的访问接口。**

也可以说

$$\boxed{封装 = 隐藏实现 + 暴露接口 + 控制访问}$$

封装可以带来两个好处：**降低耦合**和**便于修改内部实现**。只要对外接口不变，内部实现可以随便调整。

## 封装层次（针对java）

```
方法
↓
类 / 接口
↓
包
↓
模块 / 系统
```
是一种由小到大的封装层次，其中：
- **方法**：封装一段具体功能或行为的实现细节。
- **类**：封装对象的**状态（属性）和行为（方法）**。
- **接口**：主要封装的是一组**行为规范/能力约定**，强调“能做什么”，而不是“怎么做”。
- **包（package）**：把相关的类和接口组织在一起，同时配合 `public`、包访问权限等形成更大的可见性边界。

## 构造方法/构造器/构造函数
#### 特点
1. 方法名与类名相同，大小写也要一致
2. 没有返回值类型，连void都没有
3. 没有具体返回值
- 如果没有定义构造方法，编译器会给出一个默认的无参数调用方法
- 如果自己写了任意构造方法，系统将不再提供默认构造方法

## 修饰符

## 控制修饰符/访问权限修饰符

通过 **控制修饰符** 来控制类、方法、成员变量等的可见性和访问范围

| 修饰符         | 同一个类 | 同一个包 | 不同包的子类 | 不同包的普通类 |
| ----------- | ---: | ---: | -----: | ------: |
| `public`    |    ✅ |    ✅ |      ✅ |       ✅ |
| `protected` |    ✅ |    ✅ |      ✅ |       ❌ |
| 不写（default） |    ✅ |    ✅ |      ❌ |       ❌ |
| `private`   |    ✅ |    ❌ |      ❌ |       ❌ |

private 外界只是不能显式调用对应的方法，变量等，通过其他给定的方法等可以间接使用或者修改private修饰的方法和变量

## 非访问修饰符

| 修饰符            | 作用            |
| -------------- | ------------- |
| `static`       | 声明静态成员，属于类    |
| `final`        | 限制重新赋值、重写或继承  |
| `abstract`     | 声明抽象类或抽象方法    |
| `synchronized` | 控制多线程同步       |
| `volatile`     | 保证变量的可见性等并发语义 |
| `transient`    | 序列化时排除相应字段    |


# 继承
## Java
Java中的继承，描述的是事物间的所属关系，通过继承，可以使多种事物之间形成一种关系体系。

利用继承关系将多个类的相同内容抽取到单独的一个类中，抽取出的类被称为父类，而基于父类构建出来的新类被称为子类。通过继承，子类会自动拥有父类的所有非私有属性和方法。

继承使用关键字extends来实现，语法格式如下：
```
class 父类{

……

}

class 子类 extends 父类{

……

}
```

### **注**：
- 在Java中，类只支持**单继承**，不支持多继承。也就是说，一个类只能有一个直接父类。
- 子类可以继承父类的公共成员(public)和受保护的成员(protected)，但不能继承私有成员(private)。
- Java支持**多层继承**，即类的父类可以继承其他类。例如，C类继承B类，而B类可以继承A类。
```java
class A{}
class B extends A{}       //B类继承A类，B类是A类的子类
class C extends B{}       //C类继承B类，C类是B类的子类class A{}
```
- 在Java中，子类和父类是一种相对的概念，一个类既可以是某个类的父类，也可以是另一个类的子类。

## 方法重写
方法重写又称方法覆盖，重写方法需要定义在子类中定义一个与父类方法名称、参数列表、返回类型完全相同的方法。
```java
class Animal{  
    public void speak(){  
        System.out.println("An animal is making a loud noise..");  
    }  
}  
  
class Dog extends Animal{  
    @Override  
    public void speak(){  
        System.out.println("A dog is barking..");  
    }  
}  
  
class Cat extends Animal{  
    @Override  
    public void speak(){  
        System.out.println("A cat is hissing..");  
    }  
}
```
### 子类重写父类方法的注意事项:
1. **静态方法**不能被重写。静态方法属于类而不属于类的实例，因此不能被子类重写。
2. 重写方法的访问权限应比父类中被重写方法的访问权限**大或者一致**。例如，父类方法的访问权限为protected，子类重写该方法时，只能将其访问权限保持为protected或者放宽为public，而不能设置为private。
3. 由于父类的**私有方法不能被子类继承**、因此也无法被子类重写。

## super关键字

**继承是一种类与类之间的关系**，它涉及多个类，每个类都有各自的属性和方法，很有可能出现父类和子类中具有相同成员的情况。
因此，当在子类中访问子类或父类的相同成员时，可能会引起混淆。

为了解决这个问题，可以在子类中使用 **super关键字** 调用父类的成员，还可以用于在子类的构造方法中调用父类构造方法。

#### 使用super关键字访问父类成员
```java
class ElectricalApp{  
    String type;  
    public void turnOn(){  
        System.out.println("the electrical APP has opened..");  
    }  
}  
  
class TV extends ElectricalApp{  
    String type;  
    public void turnOn(){  
        System.out.println("the TV has opened");  
    }  
    public void print(){  
        super.type = "TV";  
        type = "intelligent TV";  
        System.out.println("家电的类型为" + super.type);  
        System.out.println("电视机的类型为" + type);  
        super.turnOn();  
        turnOn();  
    }  
}  
  
public class Example02 {  
    public static void main(String[] args){  
        TV tv = new TV();  
        tv.print();  
    }  
}
```

#### 使用super关键字调用父类的构造方法
子类无法继承父类的构造方法，但是可以在构造方法中使用super关键字 调用父类的构造方法
 ```java 
class ElectricalApp{  
    private String type;  
    public ElectricalApp(String type){  
        this.type = type;  
        System.out.println("父类有参构造方法被调用");  
    }  
    public String getType(){  
        return type;  
    }  
}  
  
class TV extends ElectricalApp{  
    private String brand;  
    public TV(String type, String brand){  
        super(type);  
        this.brand = brand;  
        System.out.println("子类有参构造");  
    }  
    public String getBrand(){  
        return brand;  
    }  
}  
  
public class Example02 {  
    public static void main(String[] args){  
        TV tv = new TV("电视机","abc");  
        System.out.println("此家电是一个" + tv.getType() + ",它的品牌为：" + tv.getBrand());  
    }  
}
 ```
 在Java中，每个类的构造方法中都必须调用其直接父类的一个构造方法，以确保父类的初始化工作得到执行。如果没有进行显式调用，程序会隐式调用父类的无参构造方法。

如果父类没有无参构造方法，则子类必须显式调用父类的其他构造方法，否则编译器会报错。

而且，子类在构造方法中调用父类构造方法应该放在子类构造方法的第一行。

```java
class ElectricalApp{  
    private String type;  
    public ElectricalApp(){  
        System.out.println("父类无参构造方法被调用");  
    }  
    public String getType(){  
        return type;  
    }  
}  
  
class TV extends ElectricalApp{  
    private String brand;  
    public TV(){  
        System.out.println("子类无参构造方法被调用");  
    }  
    public String getBrand(){  
        return brand;  
    }  
}  
  
public class Example02 {  
    public static void main(String[] args){  
        TV tv = new TV();  
    }  
}
```

#### super与this的区别

|比较维度|this|super|
|---|---|---|
|含义|当前对象的引用|当前对象中父类部分的引用|
|属性访问|访问本类中的属性；如果本类没有，则可以访问继承自父类的属性|直接访问父类中可访问的属性|
|方法调用|调用本类中的方法；如果本类没有，则可以调用继承自父类的方法|调用父类中可访问的方法实现|
|构造方法|`this()` 调用本类的其他构造方法|`super()` 调用直接父类的构造方法|
|主要用途|区分成员变量与局部变量、调用本类构造方法、引用当前对象|访问父类成员、调用父类构造方法|

## final关键字
final关键字在Java中的含义是不可改变的或最终的，final关键字可以修饰变量、方法和类，当程序中某个实体不需要被修改、继承或重写时，可以使用final关键字来加以限制。

- final修饰类
	使用final关键字修饰的类不能被继承，这样的类称为最终类，即没有子类。

- final关键字修饰方法
	使用final关键字修饰的方法不能被重写。在父类中使用final关键字修饰的方法，在子类中不能被重写或覆盖，其语法格式如下。
 ```
 访问修饰符 final  返回类型 方法名（）{}
 ```

- final关键字修饰变量
	使用final关键字修饰的变量称为常量，一旦初始化后，其值就不能再改变。


## 抽象：抽象类和接口
在Java编程中，经常需要描述一些抽象的概念，比如形状、车辆等，它们有共同的特征和行为，但又有不同的具体实现方式。为了更好地描述和拓展这些抽象概念，在Java中提供了两种机制：抽象类和接口。

抽象类和接口都允许定义抽象方法，具体实现则由不同的子类或实现类来提供，使得程序可以定义通用的行为规范，实现代码的灵活性和重用性。

抽象类与接口都是体现面向对象中的抽象思想，目的是为了提取共性，定义规范，而这两种机制的侧重性不同：
- 抽象类：是什么
- 接口：能做什么

![](images/download.svg)

关键字abstract用于表示抽象，可以修饰方法和类，分别表示抽象方法和抽象类。
### 抽象方法
抽象方法：只包含一个方法名，没有方法体的方法。

```
访问修饰符 abstract 返回值类型 方法名(参数列表);
```

### 抽象类
抽象类：包含了抽象方法的类就是抽象类。必须使用关键字abstract修饰。抽象类的语法格式如下。

```
abstract class 抽象类名称{
    属性;
    访问修饰符 返回值类型 方法名称(参数){                    //普通方法
        return [返回值];
    }
    访问修饰符 abstract 返回值类型 抽象方法名称(参数);     //抽象方法，无方法体
}
```

与非抽象类相比，抽象类的特别之处。

1. 抽象类中不一定包含抽象方法，但包含抽象方法的类一定是抽象类。

2. 抽象类中可以包含零个至多个普通方法。

3. 抽象类不能直接创建对象，如果创建，则编译器会报错。

4. 继承抽象类的子类必须重写父类中所有的抽象方法，否则该子类也必须声明为抽象类。

5. 抽象类不能以final关键字和private关键字修饰，因为抽象类存在的意义就是为了被子类继承。

6. 抽象类中可以包含构造方法，但它不能被显示地手动调用。当抽象类的子类实例化时，会自动调用父类的构造方法。

### 接口
接口可以被看作一种特殊的抽象类。在JDK的发展过程中，接口的特性也不断更新和优化。

在接口中，不支持私有变量，变量会被隐式的指定为public static final，也就是常量。

使用关键字interface修饰

 ```
 [public] interface 接口名 [extends 接口1,接口2……] {
	[public] [static] [final] 数据类型 常量名 = 常量;
	[public] [abstract] 返回值的数据类型 方法名([参数列表]);
	[public|private] static 返回值的数据类型 方法名([参数列表]){方法体}
	[public] default 返回值的数据类型 方法名([参数列表]){方法体}
	private  [static] 返回值的数据类型 方法名([参数列表]){方法体}
}
 ```

接口本身不能进行实例化，接口中的抽象方法、默认方法和私有方法只能通过其实现类的对象进行调用。Java提供了关键字implements用于实现接口。

类实现接口的语法格式如下：
```
修饰符 class 类名 implements 接口1,接口2,...{
    ……
}
```
- 一个类可以同时实现多个接口，使用英文逗号分隔。
- 实现类必须实现接口 **所有** 的抽象方法。

当一个类既需要实现接口，又需要继承另一个类时，语法格式如下：
```
class 类名 extends 父类名 implements 接口{
}
```

- 一个接口可以通过extends关键字继承另一个接口，这样的接口称为子接口，它会继承父接口的方法声明。

- 当一个类实现两个接口，且两个接口中存在相同的抽象方法时，类中只需要重写一次这个方法即可，既表示重写接口1的，也表示重写接口2的。



# 多态

多态本来是生物学里的概念，表示地球上的生物在形态和状态方面的多样性。在Java的面向对象中，多态通常指的是运行时多态，当一个子类继承一个父类并重写父类中的方法时，或者一个子类实现一个接口并实现接口中的方法时，同一个行为可以有多个不同表现形式。

## 对象多态
指同一个引用变量可以引用不同类型的对象，一般表现为一个父类的引用可以指向不同的子类对象。例如父类Animal有两个子类Cat和Dog，一个Animal对象可以指向一个Dog对象或者一个Cat对象

例如：
 ```java
 class Animal {
    public void speak() {
        System.out.println("动物发出声音");
    }
}

class Dog extends Animal {
    @Override
    public void speak() {
        System.out.println("汪汪！");
    }
}

class Cat extends Animal {
    @Override
    public void speak() {
        System.out.println("喵喵！");
    }
}

public class Main{
	public static void main(String[] args){
		Animal animal;
		animal = new Dog();
		animal.speak();  // 汪汪！
		animal = new Cat();
		animal.speak();  // 喵喵！
	}
}
 ```
### 对象类型转换
多态形式下，使用父类应用变量引用不同子类对象可以提高代码灵活性。但是编译器只认识引用变量的类型，而不知道它所引用的具体对象的类型，因此无法直接调用子类特有的方法和属性。

为了解决这个问题，可以进行类型转换。Java中的对象类型转换有 **向上转型** 和 **向下转型** 两种。
- 向下转型：指将**父类的引用变量**转换为**子类的引用变量**，从而获得对子类特有方法和属性的访问权限。
```
子类类型 变量名 = （子类类型） 父类变量名;
```
- 向上转型：将子类对象赋值给父类引用变量。
```
父类类型 变量名 = new 子类对象;
```
向上转型的过程程序会自动完成，而向下转型需要显示地编写类型转换代码，**并且需要指明转型后的子类类型**

### instanceof关键字
用于检查对象是否是特定类型的实例

```
object instanceof type
```

返回值：boolean类型，如果object是type的实例或type子类的实例，则返回true；否则返回false


## 行为多态
也称为方法多态，当用父类引用变量调用被子类重写的方法时，程序会根据对象的实际类型来确定调用哪个方法，实现不同对象调用相同方法时的不同响应。也就是说不同对象调用相同方法，可能会表现出不同的行为。
- 编译时多态/静态多态
	方法重载：方法名相同，参数列表不同(参数个数/类型/排列顺序序不同)
	（方法签名=方法名+参数类型列表）
- 运行时多态/动态多态
		方法重写
		父类引用指向子对象

# 内部类

在Java中有一种特殊的类，它被定义在其他类的内部，这样的类称为内部类，内部类所在的类称为外部类。根据定义位置、访问权限和定义方式的不同，Java中的内部类主要分为**成员内部类**、**局部内部类**、**匿名内部类**和**静态内部类**。

## 成员内部类

- **成员内部类概念**：定义在一个类的成员位置的类。
- **访问权限**：成员内部类可以访问外部类的所有成员变量和方法，包括 **private 成员**。并可以有自己的成员变量和方法
- **创建内部类对象**：先创建外部类的对象，然后再通过外部类的对象创建内部类对象。
- 定义位置：定义在外部类中，与成员变量、成员方法同级。
- 对象依赖：成员内部类对象依赖于一个外部类对象。
- 外部调用：只要满足访问权限，可以在外部创建和使用成员内部类对象。

```txt
外部类名.成员内部类名 变量名 = 外部类对象.new 成员内部类名();
```

#### 例子
```java
class DeviceController{  
    private String controllerName;  
    public DeviceController(String controllerName){  
        this.controllerName = controllerName;  
    }  
  
    public void connectToDevice(){  
        System.out.println("connected successfully...");  
    }  
  
    class Device{  
        private String deviceName;  
        public Device(String deviceName){  
            this.deviceName = deviceName;  
        }  
        public void powerOn(){  
            System.out.println(controllerName +  
                    " controlled " + deviceName + " to open!");  
        }  
  
        public void powerOff(){  
            System.out.println(controllerName +  
                    " controlled " + deviceName + " to off!");  
        }  
    }  
}  
  
public class Example16 {  
    public static void main(String[] args){  
        DeviceController controller = new DeviceController("Device Controller");  
        controller.connectToDevice();  
        DeviceController.Device device = controller.new Device("Dv.1");  
        device.powerOn();  
        device.powerOff();  
    }  
}
```

## 局部内部类

- 局部内部类概念：是定义在方法中的类，它和局部变量一样，只在方法中有效。
- 访问权限：局部内部类可以访问外部类的所有成员变量和方法，而局部内部类中变量和方法只能在局部内部类所在的方法中被访问。
- 创建局部内部类对象：局部内部类只能在方法内部或作用域内部被实例化，创建局部内部类的语法格式与普通类相同。
- 局部内部类的参数表的参数（局部参数）不能被二次修改，或者说保持final的性质

#### 例子
```cpp
class Calculator{

    public void performCalculation(int num1,int num2, char operation){
        class OperationCalculator{
            public int add(){
                return num1+num2;
            }
            public int sub(){
                return num1-num2;
            }
        }

        OperationCalculator calculator = new OperationCalculator();
        if(operation=='+'){
            System.out.println("result: "+ calculator.add());
        }
        else if(operation=='-'){
            System.out.println("result: " + calculator.sub());
        }
        else{
            System.out.println("Error! ");
        }
    }
}

public class Example17 {
    public static void main(String[] args){
        Calculator calculator = new Calculator();
        calculator.performCalculation(5,3,'+');
        calculator.performCalculation(5,3,'-');
        calculator.performCalculation(5,3,'*');

    }
}
```

## 匿名内部类

- **匿名内部类概念**：没有名字的内部类，它通常用于一次性地定义一个类并创建其对象。匿名内部类不需要显式地定义一个类，而是在创建对象的同时定义这个类。匿名内部类通常作为方法的参数、返回值或变量的值使用。
- 创建匿名内部类的语法格式：
```
new 继承的父类名或实现的接口名(){
    // 匿名内部类的成员变量、方法等
};
```
- 通过上述语法格式创建了一个匿名内部类，并同时创建了该类的对象。这个匿名内部类继承了指定父类或实现了指定接口。

```java
interface Swim{  
    void swimming();  
}  
  
public class Example18 {  
//    public static void main(String[] args){  
//        String name = "Tom";  
//        new Swim(){  
//            @Override  
//            public void swimming(){  
//                System.out.println(name + " has learned to swim freestyle..");  
//            }  
//        }.swimming();  
//        new Swim(){  
//            @Override  
//            public void swimming(){  
//                System.out.println(name + " has learned to swim breaststroke..");  
//            }  
//        }.swimming();  
//    }  
    public static void learnSwim(Swim swim){  
        swim.swimming();  
    }  
    public static void main(String[] args){  
        String name = "xiao m";  
        learnSwim(new Swim(){  
            @Override  
            public void swimming(){  
                System.out.println(name + " has learned to swim freestyle..");  
            }  
        });  
  
        learnSwim(new Swim(){  
            @Override  
            public void swimming(){  
                System.out.println(name + " has learned to swim breaststroke..");  
            }  
        });  
    }  
}
```
## 静态内部类
- **静态内部类概念**：特殊的成员内部类，它使用static关键字修饰，与类的静态成员类似，都属于外部类本身，而不属于外部类的实例。
- 访问权限：静态内部类只能访问外部类的静态成员，通过外部类访问静态内部类的成员时，可以跳过外部类直接访问。
- 创建静态内部类对象的格式：
```
外部类名.静态内部类名 变量名 = new 外部类名.静态内部类名();
```


```java
class ManageSystem{  
    static String systemLog = "Enter the Management System";  
  
    static class DataSave{  
        void printDataLog(){  
            System.out.println(systemLog);  
            System.out.println("Export data log");  
        }  
    }  
}  
  
public class Example20 {  
    public static void main(String[] args){  
        ManageSystem.DataSave dataSave = new ManageSystem.DataSave();  
        dataSave.printDataLog();  
    }  
}
```