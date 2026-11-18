---
title: 机器学习-图像分割
published: 2026-11-15
tags:
  - 机器学习
  - 深度学习
  - Python
category: 开发笔记
---
# 数据集
原数据集作者没有公开，我另外找的有关无人机航拍植被的数据集
[数据集链接(Kaggle)](https://www.kaggle.com/datasets/bulentsiyah/semantic-drone-dataset?resource=download)

# U-net
论文原文：
[U-Net: Convolutional Networks for Biomedical Image Segmentation](https://arxiv.org/pdf/1505.04597)
## 关于U-net一些理解

U-net是做图像分割的经典模型之一。最早是为了解决医学图像图像分割的一些任务所设计的卷积网络模型。在电子显微镜图像分割任务中表现突出。对于这个网络适合的场景以及它的计算方式，就是计算一个一个像素点的语义信息，我认为该网络非常适合处理细小密集的目标（当时了解到处理植被信息的时候也在思考检测任务应该怎么做，后来发现完全不一样）下载完数据集后发现标签和检测任务完全不一样，之前的标签是坐标形式，但是分割任务是以mask的形式（图片形式）存在的。
![](images/res.png)

![](images/Pasted%20image%2020261118204749.png)
网络架构方面，整个网络的前向传播结构先做下采样，再做上采样，整个过程就像字母U。在学习过程中最不相同的其实就是后半段上采样的过程，与检测任务的卷积神经网络不同，它会进行复原操作（转置卷积操作）复原图片大小
