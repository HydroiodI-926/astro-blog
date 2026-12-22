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

```
	Java new
	
	   ↓
	   
	创建对象所需空间
	
	   ↓
	   
	对象初始化
	
	   ↓
	   
	执行构造方法
	
	   ↓
	   
	得到对象引用
```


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

## this关键字

this关键字代表当前对象的引用，可以用来访问当前对象的成员变量、成员方法和构造方法。下面详细介绍this关键字在以上三种场景中的使用

### this关键字访问成员变量

如果方法中存在与成员变量同名的局部变量，在方法中引用变量时，局部变量的作用域会覆盖成员变量，导致无法直接访问成员变量。this关键字可以用于明确指定访问的是成员变量，而不是局部变量。

### this关键字调用成员方法

使用this关键字可以在类的成员方法中调用其他成员方法，以完成一些特定的功能。

```java
class Book {  
    private String title;  
    private String author;  
    private int pageCount;  
  
    public Book(String title, String author, int pageCount) {  
        this.title = title;  
        this.author = author;  
        this.pageCount = pageCount;  
    }  
  
    public void displayBookDetails() {  
        System.out.println("书名：" + title);  
        System.out.println("作者：" + author);  
        this.displayPageCount(); // 使用this关键字调用其他成员方法  
    }  
  
    private void displayPageCount() {  
        System.out.println("页数: " + pageCount);  
    }  
}  
  
public class Example08 {  
    public static void main(String[] args) {  
        Book book = new Book("Java基础入门", "张三", 400);  
        book.displayBookDetails();  
    }  
}
```
### this关键字调用构造方法

当一个类中有多个构造方法时，可以在一个构造方法中使用this关键字调用类中的另一个构造方法，从而避免代码重复。



this关键字调用构造方法的注意事项:

（1）语法格式：使用this关键字调用构造方法的语法格式为“this(参数)”，不能写成“this.类名(参数)”。通过参数的不同

（2）调用位置。使用this关键字只能在构造方法中调用其他构造方法，而不能在其他成员方法中通过this关键字调用构造方法。

（3）this()语句的出现位置。在构造方法中，this()语句必须放在第一行，且只能出现一次

（4）互相调用。不能在一个类的两个构造方法中使用this关键字互相调用。例如右边程序的写法是错误的。
# 继承
## Java
Java中的继承，描述的是事物间的所属关系，通过继承，可以使多种事物之间形成一种关系体系。

利用继承关系将多个类的相同内容抽取到单独的一个类中，抽取出的类被称为父类，而基于父类构建出来的新类被称为子类。通过继承，子类会自动拥有父类的所有非私有属性和方法。

继承使用关键字extends来实现，语法格式如下：
```
class 父类{
}

class 子类 extends 父类{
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

# Java API
Java API（Application Programming Interface，应用程序编程接口）是指Java中所提供的一系列类库、接口文件和相关工具。Java API中包含了许多已实现并经过测试的常用功能，开发人员可以直接调用API中提供的类和接口，快速地完成应用程序的开发，避免重复造轮子，从而提高软件开发和维护的效率。本章将对Java提供的常用API进行讲解。

## Object类
Object类是Java中所有类的父类，也就是说，每个Java类都会直接或者间接地继承Object类。Object类提供了所有Java对象都具有的通用方法

|方法|主要作用|关键知识点|
|---|---|---|
|equals()|判断对象是否相等|可以重写|
|hashCode()|获取哈希值|与 equals 有约定|
|getClass()|获取对象实际类型|运行时类型|
|toString()|获取对象字符串表示|可以重写|
### equals()方法

默认情况下，equals()方法使用的是对象的引用比较，即比较内存地址。然而，在实际开发中，往往需要根据对象的内容或特定字段来判断两个对象是否相等，而不仅仅是比较内存地址。

对此开发者可以在自定义类中重写equals()方法，在重写的方法中自定义比较的标准。

     需要注意的是，Java 官方规定重写equals()方法来定义对象相等的准则时，也必须重写与之相对应的 hashCode()方法，以便于在哈希表中存储对象时，能够恰好确定对象在哈希表中的存储位置。

| 比较方式       | 基本数据类型     | 引用数据类型            |
| ---------- | ---------- | ----------------- |
| `==`       | 比较数值是否相等   | 比较是否为同一个对象        |
| `equals()` | 不能直接用于基本类型 | 默认比较是否为同一个对象，可以重写 |

### hashCode()方法

hashCode()方法获取到对象的哈希值是一个int类型的整数，用于快速定位对象在哈希表中的存储位置的索引。

      不同的对象可能会计算得到相同的哈希值，对此在使用哈希值比较对象时，应该结合equals()方法进行判断。

### toString()方法

toString()方法返回的是一个对象的字符串表示，该字符串由该对象对应的类名、符号“@”和该对象的哈希值组成。

开发者可以在自定义类中根据具体的需求重写toString()方法，返回更有意义和具体信息的字符串表示，以便在调试、日志记录、输出等场景下更好地获取对象的内容。

# 集合

ava中的集合是指Java提供的一系列接口和实现类，通过这些接口和实现类可以很方便地存储和管理对象，Java中的集合位于java.util包中，其按照存储结构可以分为单列集合Collection和双列集合Map两大类，单列集合中每个元素是一个独立的单一数据，而双列集合中每个元素由两个数据组成。

![](images/Pasted%20image%2020261209185953.png)

**虚线框是接口**，**实线框是实现类**

Vector类和HashTable类是线程安全类，但不考虑多线程时，效率相对低一些，非多线程程序中建议使用ArrayList代替Vector，HashMap代替HashTable

## Collection集合
单列集合类的根接口，它有两个重要的子接口，分别为List和Set。其中，List中存放的元素有序且可重复，常用的实现类有ArrayList和LinkedList；Set存放的元素无序且不允许有重复元素，常用的实现类有HashSet和TreeSet。

| 增删方法                      | 功能                 | 返回值           |
| ------------------------- | ------------------ | ------------- |
| `add(E e)`                | 添加一个元素             | 是否添加成功/集合是否改变 |
| `addAll(Collection c)`    | 添加另一个集合中的所有元素      | 集合是否改变        |
| `remove(Object o)`        | 删除指定元素             | 是否删除成功        |
| `removeAll(Collection c)` | 删除当前集合中与 c 重合的所有元素 | 集合是否改变        |
| `clear()`                 | 清空集合               | 无返回值          |

| 查询方法                        | 功能                 |
| --------------------------- | ------------------ |
| `isEmpty()`                 | 判断集合是否为空           |
| `contains(Object o)`        | 判断集合是否包含指定元素       |
| `containsAll(Collection c)` | 判断集合是否包含另一个集合的所有元素 |
| `size()`                    | 获取集合中元素的数量         |
#### 集合的遍历操作

```java
Iterator<Integer> it = list.iterator();

while (it.hasNext()) {
    Integer value = it.next();
    System.out.println(value);
}
```
### List集合

List集合是一个有序集合，允许存储重复的元素。List集合中的元素按照插入的顺序进行存储，并且可以通过索引访问和操作其中的元素。

| 方法                                        | 功能                                                                  | 返回值     |
| ----------------------------------------- | ------------------------------------------------------------------- | ------- |
| `add(int index, Object element)`          | 在指定索引位置插入元素                                                         |         |
| `addAll(int index, Collection c)`         | 在指定索引位置插入另一个集合的所有元素                                                 |         |
| `get(int index)`                          | 获取指定索引的元素                                                           | 被获取的元素  |
| `remove(int index)`                       | 删除指定索引的元素                                                           | 被删除的元素  |
| `set(int index, Object element)`          | 替换指定索引的元素                                                           | 被替换的旧元素 |
| `indexOf(Object o)`                       | 返回元素第一次出现的索引                                                        |         |
| `lastIndexOf(Object o)`                   | 返回元素最后一次出现的索引                                                       |         |
| ```subList(int fromIndex, int toIndex)``` | 截取子list，左闭右开，`subList()` 返回的不是完全独立的新集合，而是原集合的一个视图。对这个视图进行修改，会影响原集合。 |         |
#### ArrayList集合
ArrayList集合是List集合的一个实现类，其内部封装了一个长度可变的数组对象，当存入的元素超过数组长度时，ArrayList会分配一个更大的数组来存储这些元素，因此可以将ArrayList集合看作一个长度可变的数组。

ArrayList具有数组的特点，即读取元素效率较高，插入和删除元素时，可能需要移动其他元素的位置，导致效率相对低一些。

##### 构造方法
| 构造方法                    | 初始元素数量  | 初始容量           | 功能描述                             |
| ----------------------- | ------- | -------------- | -------------------------------- |
| `ArrayList()`           | 0       | 默认 10（首次添加时分配） | 创建一个初始容量为10的空ArrayList对象         |
| `ArrayList(int)`        | 0       | 指定值            | 创建一个指定初始容量的空ArrayList对象          |
| `ArrayList(Collection)` | 原集合元素数量 | 根据原集合大小确定      | 创建一个包含指定Collection元素的ArrayList对象 |
#### LinkedList集合
如果需要频繁向集合中插入和删除元素，可以使用List集合的另一个实现类LinkedList




## Map集合

双列集合类的根接口，用于存储具有键（Key）和值（Value）映射关系的键值对。其中，键是用于唯一标识一个元素的对象，值是与该键相关联的对象，在使用Map集合时可以通过指定的键找到对应的值。Map集合的主要实现类有HashMap和TreeMap。

# 泛型

默认情况下把一个对象存入集合后，再次取出该对象时，该对象的编译类型就变成了Object类型。

集合设计成这样，提高了通用性，但是也带来了一些类型不安全的问题。例如，集合可以存储任意类型的对象，所以在取出对象时通常需要进行强制类型转换。如果不知道实际参数类型，就无法进行强制类型转换。

为了避免进行强制类型转换，同时提高类型的安全性，Java引入了“参数化类型(parameterized type)”的概念，也就是泛型。

泛型就是指给类型指定一个参数，在使用时再指定此参数的具体值，这样一来就可以根据不同的需求操作不同类型的数据，使得代码更加灵活和可扩展。

集合引入泛型之后，会在使用或者调用时传入具体的类型以确定最终的数据类型，所以集合需要存储什么类型的数据，在创建集合时传入对应的类型即可。


# I/O

## File类

File类是Java中用于对磁盘上的文件和目录的抽象表示形式的类，它位于java.io包中。通过实例化File对象，可以对文件或目录进行一些基本的操作，如创建、删除、重命名、判断是否存在等


### 常用方法

1.  判断和获取方法

|方法声明|功能描述|
|---|---|
|`boolean exists()`|判断 File 对象对应的文件或目录是否存在，若存在则返回 `true`，否则返回 `false`|
|`boolean isFile()`|判断 File 对象对应的是否是文件（不是目录），若是文件则返回 `true`，反之返回 `false`|
|`boolean isDirectory()`|判断 File 对象对应的是否是目录（不是文件），若是目录则返回 `true`，反之返回 `false`|
|`boolean isAbsolute()`|判断 File 对象对应的文件或目录是否是绝对路径|
|`boolean canRead()`|判断 File 对象对应的文件是否可以读取，若可以则返回 `true`，反之返回 `false`|
|`boolean canWrite()`|判断 File 对象对应的文件是否可以修改，若可以则返回 `true`，反之返回 `false`|

2.  创建和删除方法

| 方法声明                      | 功能描述                                                       |
| ------------------------- | ---------------------------------------------------------- |
| `boolean createNewFile()` | 当 File 对象对应的文件不存在时，该方法将新建一个文件，若创建成功则返回 `true`，否则返回 `false` |
| `boolean mkdir()`         | 新建一个目录，若创建成功则返回 `true`，否则返回 `false`                        |
| `boolean mkdirs()`        | 新建多级目录（包括创建所需但不存在的父目录），若创建成功则返回 `true`，否则返回 `false`        |
| `boolean delete()`        | 删除 File 对象对应的文件或目录（不能删除非空目录），若删除成功则返回 `true`，否则返回 `false`  |

3.  遍历目录

## I/O流概述
File类主要用于操作文件的属性和路径，无法直接操作文件中的内容。如果程序需要对文件中的内容进行读取或写入，就需要使用I/O流。

I/O流以流的形式进行数据的输入和输出，可以对文件或网络中的数据进行读取和写入操作。

Java中的I/O流有很多种，根据数据传输方向的不同，可以分为输入流和输出流；根据操作数据的不同，可以分为字节流和字符流。

### 输入流和输出流

- **输入流**：用于从磁盘、网络等来源将数据读取到程序中。通过输入流，程序可以从 **文件** 或者 **网络** 中 **读取数据** 并在 **程序** 中进行处理。

- **输出流**：则用于将 **程序** 中的数据写入到 **磁盘**、**网络** 等目标位置。通过输出流，程序可以将数据写入到磁盘或者发送到网络中。

![](images/Pasted%20image%2020261210110753.png)

### 字节流和字符流

在Java的I/O流中，数据本质上是由一组二进制位构成的序列。为了方便对不同类型的数据进行处理，Java提供了字节流和字符流两种类型的I/O流

#### **字节流**
**以字节为单位** 来处理流上的数据。字节流适用于处理 **二进制数据** ，如 **图像**、**音频等**，Java中用于处理二进制数据，以字节为基本单位进行读取和写入操作的流称为字节流

###### I/O流的继承体系（字节流）
![](images/Pasted%20image%2020261210111031.png)


##### InputStream
InputStream是Java中所有字节输入流的父类，它提供了一系列方法来读取字节数据，其中常用的方法如下表所示

| 方法声明                                   | 功能描述                                                                                                  |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `int read()`                           | 从输入流读取一个字节，把它转换为 0～255 的整数，并返回该整数                                                                     |
| `int read(byte[] b)`                   | 从输入流读取若干字节，把它们保存到参数 b 指定的字节数组中，返回值为读取到的字节数，如果已到达流的末尾，返回值为 `-1`                                        |
| `int read(byte[] b, int off, int len)` | 从输入流读取若干字节，把它们保存到参数 b 指定的字节数组中，`off` 指定字节数组开始保存数据的起始索引，`len` 表示读取的字节数，返回值为读取到的字节数，如果已到达流的末尾，返回值为 `-1` |
| `void close()`                         | 关闭此输入流并释放与该流关联的所有系统资源                                                                                 |

- InputStream是一个抽象类，需要通过实例化其子类的对象来使用字节输入流。FileInputStream是InputStream的一个子类，专门用于从文件中读取数据。

- FileInputStream的构造方法可以接收 **一个文件名** 或者 **一个File对象** 作为参数，通过这个参数可以指定要读取数据的文件。

- 在创建FileInputStream对象时，如果文件不存在或者无法访问，会抛出 **FileNotFoundException异常**。

##### OutputStream

|方法声明|功能描述|
|---|---|
|`void write(int b)`|向输出流写入一个字节|
|`void write(byte[] b)`|将字节数组中的所有字节写到输出流|
|`void write(byte[] b, int off, int len)`|将 byte 数组中从偏移量 `off` 开始的 `len` 个字节写入输出流|
|`void flush()`|刷新输出流并强制写出所有缓冲的输出字节|
|`void close()`|关闭输出流并释放与此流相关的所有系统资源|

- 与InputStream类类似，使用OutputStream类时必须先通过子类实例化对象。OutputStream类有多个子类，其中FileOutputStream子类是操作文件的字节输出流。

- FileOutputStream的构造方法可以接收一个文件名或者一个File对象作为参数，通过这个参数可以指定要写入数据的文件。

- 在创建FileOutputStream对象时，如果文件不存在，则会创建一个新的文件；如果文件已经存在，如果没有指定其他参数，默认会覆盖原有的文件内容。


#### **字符流**

**以字符为单位** 来处理流上的数据。字符流适用于处理 **文本数据**，如对文本文件中的内容进行 **读写**

###### I/O流的继承体系（字符流）
![](images/Pasted%20image%2020261210111225.png)

##### Reader

Reader 是字符输入流的顶级父类，用于从网络或磁盘等数据源中以字符为单位读取数据。

| 方法声明                                      | 功能描述                                                                                                         |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `int read()`                              | 从输入流中读取一个字符，并返回其 Unicode 值，如果到达流的末尾，则返回 `-1`                                                                 |
| `int read(char cbuf[])`                   | 从输入流中读取若干个字符，并将其存储到指定的字符数组 `cbuf` 中，返回值为读取到的字符数，如果已到达流的末尾，则返回 `-1`                                           |
| `int read(char cbuf[], int off, int len)` | 从输入流中读取若干个字符，并将其存储到指定的字符数组 `cbuf` 中；`off` 参数表示从数组的哪个位置开始存储，`len` 参数表示最多读取的字符数。返回值为读取到的字符数，如果已到达流的末尾，则返回 `-1` |
| `void close()`                            | 用于关闭输入流，释放与之相关的系统资源                                                                                          |
| `long transferTo(Writer out)`             | 用于将输入流中的字符数据直接传输到指定的输出流 `Writer` 中                                                                           |

- 使用Reader类时，需要先使用其子类进行实例化。

- Reader类有多个子类，其中FileReader子类是用于操作文件的字符输入流，开发者可以使用构造函数FileReader(String fileName)或FileReader(File file)来创建一个FileReader对象，并指定要读取的文件。

##### Writer

Writer 是字符输出流的顶级父类，用于以字符为单位将数据写入网络或磁盘等各种目标中。

|方法声明|功能描述|
|---|---|
|`void write(char cbuf[])`|将字符数组 `cbuf` 中的所有字符写入到输出流中|
|`void write(char cbuf[], int off, int len)`|将字符数组 `cbuf` 中从偏移量 `off` 开始的 `len` 个字符写入到输出流中|
|`void write(String str)`|将字符串 `str` 写入到输出流中|
|`void write(String str, int off, int len)`|将字符串 `str` 中从偏移量 `off` 开始的 `len` 个字符写入到输出流中|
|`void flush()`|强制将缓冲区的数据同步到输出流中|
|`void close()`|关闭输出流，释放与之相关的资源|

- 在使用Writer类时，同样需要通过其子类进行实例化。

- FileWriter是Writer类的一个子类，用于向文件中以字符为单位写入数据。FileWriter提供了构造函数FileWriter(String fileName)或FileWriter(File file)来创建一个FileWriter对象，并指定要写入的文件。

FileWriter同FileOutputStream一样，如果指定的文件不存在，就会先创建文件，再写入数据；如果文件存在，则向文件中写入数据时，会默认覆盖原文件的内容。如果想在原文件末尾追加数据，需要调用如下重载的构造方法创建FileWriter对象。

```java
FileWriter(File file, Boolean append)
// or
FileWriter(String filename, Boolean append)
```


### 缓冲流

在Java IO中，每一次读写操作都会涉及到系统资源的调度，包括磁盘的访问和内存的申请等，这些调度都会占用一定时间，当读写量较大时可能会影响程序性能。

为此，Java IO提供了一种缓冲流，它通过在内存中设置一个默认大小的数组作为缓冲区，来提高读写数据的效率。

缓冲流提高IO效率的关键在于利用了内存和硬盘读写速度的差异。它通过一次性从硬盘读取较大的数据块到内存中的缓冲区，使得程序可以从缓冲区中读取数据，减少了对硬盘的频繁访问，从而提升了IO操作的效率。

![](images/Pasted%20image%2020261210114136.png)


需要说明的是，缓冲流是对原始流（字节流和字符流）的增强，它属于处理流，需要套接在原始流之上。也就是说，缓冲流需要依赖于原始流进行使用。

Java IO中提供了字节缓冲流和字符缓冲流两种缓冲流，使用缓冲流需要及时调用close()方法或flush()方法刷新缓冲区，确保所有数据都被写入或读取。

#### 字节缓冲流

- **BufferedInputStream**: 是InputStream的子类，当从BufferedInputStream中读取字节时，BufferedInputStream会从底层输入流中读取一块数据到内部缓冲区，然后根据需要从内部缓冲区中读取数据
- **BufferedOutputStream**: 是OutputStream的子类，当向BufferedOutputStream中写入字节时，它会先将数据存储在内部缓冲区中，只有当缓冲区满了或调用了flush()、close()方法时，才会将缓冲区中的数据真正写入到底层输出流

由于缓冲流需要依赖于原始流进行使用，所以BufferedInputStream类和BufferedOutputStream类的构造方法分别接收InputStream和OutputStream类型的参数作为被包装对象，从而在读写字节数据时提供缓冲功能。

#### 字符缓冲流

- **BufferedReader**: 是Reader的子类，当从BufferedReader中读取字符时，BufferedReader会从底层输入流中读取一块数据，然后根据需要从内部缓冲区中提取字符。BufferedReader提供了一个增强方法readLine()，可以更高效的读取数据。
- **BufferedWriter**: 是Writer的子类，当向BufferedWriter中写入字符时，它会先将数据存储在内部缓冲区中，只有当缓冲区满了或调用了flush()方法时，才会将缓冲区中的数据真正写入到底层输出流。